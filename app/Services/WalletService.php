<?php

namespace App\Services;

use App\Enums\TopupStatus;
use App\Enums\WalletTransactionType;
use App\Events\TopupApprovedEvent;
use App\Exceptions\InsufficientBalanceException;
use App\Models\QrisGeneration;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;

class WalletService
{
    /**
     * Check if user has enough balance for a fee.
     */
    public function hasSufficientBalance(User $user, float $fee): bool
    {
        $wallet = $user->wallet;

        return $wallet !== null && (float) $wallet->balance >= $fee;
    }

    /**
     * Atomically deduct generation fee from user wallet using pessimistic row locking.
     *
     * @throws InsufficientBalanceException
     */
    public function deductGenerateFee(User $user, float $fee, QrisGeneration $generation): WalletTransaction
    {
        return DB::transaction(function () use ($user, $fee, $generation): WalletTransaction {
            /** @var Wallet $wallet */
            $wallet = Wallet::where('user_id', $user->id)
                ->lockForUpdate()
                ->firstOrFail();

            $currentBalance = (float) $wallet->balance;

            if ($currentBalance < $fee) {
                throw new InsufficientBalanceException(
                    currentBalance: $currentBalance,
                    requiredFee: $fee,
                    message: 'Saldo Anda (Rp '.number_format($currentBalance, 0, ',', '.').') tidak mencukupi untuk biaya generate (Rp '.number_format($fee, 0, ',', '.').'). Silakan topup saldo terlebih dahulu.'
                );
            }

            $balanceBefore = $currentBalance;
            $balanceAfter = $balanceBefore - $fee;

            $wallet->balance = $balanceAfter;
            $wallet->save();

            return WalletTransaction::create([
                'wallet_id' => $wallet->id,
                'type' => WalletTransactionType::Debit,
                'amount' => $fee,
                'balance_before' => $balanceBefore,
                'balance_after' => $balanceAfter,
                'reference_type' => 'qris_generation',
                'reference_id' => $generation->id,
                'description' => "Biaya generate QRIS dinamis ref: {$generation->reference_id} (Kode: {$generation->customerQris->qris_code})",
                'created_at' => now(),
            ]);
        });
    }

    /**
     * Atomically approve topup request and credit user's wallet.
     */
    public function approveTopup(TopupRequest $topup, User $admin): WalletTransaction
    {
        return DB::transaction(function () use ($topup, $admin): WalletTransaction {
            /** @var TopupRequest $lockedTopup */
            $lockedTopup = TopupRequest::where('id', $topup->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedTopup->status === TopupStatus::Approved) {
                return WalletTransaction::where('reference_type', 'topup_request')
                    ->where('reference_id', $lockedTopup->id)
                    ->latest('created_at')
                    ->firstOrFail();
            }

            /** @var Wallet $wallet */
            $wallet = Wallet::where('user_id', $lockedTopup->user_id)
                ->lockForUpdate()
                ->first();

            if (! $wallet) {
                $wallet = Wallet::create(['user_id' => $lockedTopup->user_id, 'balance' => 0]);
            }

            $amount = (float) $lockedTopup->amount;
            $balanceBefore = (float) $wallet->balance;
            $balanceAfter = $balanceBefore + $amount;

            $wallet->balance = $balanceAfter;
            $wallet->save();

            $lockedTopup->update([
                'status' => TopupStatus::Approved,
                'approved_by_user_id' => $admin->id,
                'paid_at' => now(),
            ]);

            $transaction = WalletTransaction::create([
                'wallet_id' => $wallet->id,
                'type' => WalletTransactionType::Credit,
                'amount' => $amount,
                'balance_before' => $balanceBefore,
                'balance_after' => $balanceAfter,
                'reference_type' => 'topup_request',
                'reference_id' => $lockedTopup->id,
                'description' => "Topup saldo disetujui [Inv: {$lockedTopup->invoice_number}] oleh {$admin->name}",
                'created_at' => now(),
            ]);

            try {
                broadcast(new TopupApprovedEvent($lockedTopup, $balanceAfter));
            } catch (\Throwable) {
                // Ignore broadcast exception if Reverb server is offline
            }

            return $transaction;
        });
    }

    /**
     * Reject topup request with explanation note.
     */
    public function rejectTopup(TopupRequest $topup, User $admin, string $reason): void
    {
        $topup->update([
            'status' => TopupStatus::Rejected,
            'admin_notes' => $reason,
            'approved_by_user_id' => $admin->id,
        ]);
    }
}
