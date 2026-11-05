<?php

namespace App\Http\Controllers\Api;

use App\Enums\QrisStatus;
use App\Exceptions\InsufficientBalanceException;
use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\MerchantWebhook;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Services\QrisService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class QrisGenerateController extends Controller
{
    public function __construct(
        protected QrisService $qrisService,
        protected WalletService $walletService
    ) {}

    /**
     * Generate a Dynamic QRIS payload and deduct transaction fee atomically.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
            'reference_id' => ['required', 'string', 'max:100'],
            'qris_code' => ['nullable', 'string', 'max:50'],
            'format' => ['nullable', 'string', 'in:svg,base64,data_uri,string'],
            'callback_url' => ['nullable', 'url', 'max:500'],
            'webhook_url' => ['nullable', 'url', 'max:500'],
        ]);

        /** @var User $user */
        $user = $request->user();
        $amount = (float) $validated['amount'];
        $referenceId = trim($validated['reference_id']);
        $requestedCode = $validated['qris_code'] ?? null;
        $callbackUrl = $validated['callback_url'] ?? $validated['webhook_url'] ?? null;
        $fee = $user->getActiveFee();

        // 1. Pre-check balance
        if (! $this->walletService->hasSufficientBalance($user, $fee)) {
            $currentBalance = (float) ($user->wallet?->balance ?? 0.0);

            return response()->json([
                'success' => false,
                'error_code' => 'INSUFFICIENT_BALANCE',
                'message' => 'Saldo akun Anda (Rp '.number_format($currentBalance, 0, ',', '.').') tidak mencukupi untuk biaya generate (Biaya: Rp '.number_format($fee, 0, ',', '.').'). Silakan lakukan topup saldo terlebih dahulu.',
                'current_balance' => $currentBalance,
                'required_fee' => $fee,
            ], 402);
        }

        // 2. Select QRIS (Specific Code vs Random Active Rotation)
        /** @var ?CustomerQris $qris */
        if ($requestedCode && strtolower($requestedCode) !== 'random') {
            $qris = CustomerQris::where('user_id', $user->id)
                ->where('qris_code', $requestedCode)
                ->where('is_active', true)
                ->first();

            if (! $qris) {
                return response()->json([
                    'success' => false,
                    'error_code' => 'QRIS_CODE_NOT_FOUND',
                    'message' => "QRIS dengan kode '{$requestedCode}' tidak ditemukan atau sedang dinonaktifkan.",
                ], 404);
            }
        } else {
            // Random load balancing rotation
            $qris = CustomerQris::where('user_id', $user->id)
                ->where('is_active', true)
                ->inRandomOrder()
                ->first();

            if (! $qris) {
                return response()->json([
                    'success' => false,
                    'error_code' => 'NO_ACTIVE_QRIS',
                    'message' => 'Tidak ada QRIS aktif yang terdaftar pada akun merchant Anda. Silakan daftarkan QRIS statis di dashboard.',
                ], 404);
            }
        }

        try {
            // 3. Transform Static to Dynamic Payload
            $dynamicPayload = $this->qrisService->convertToDynamic(
                staticPayload: $qris->raw_static_payload,
                amount: $amount,
                referenceId: $referenceId
            );

            // Render QR visual
            $dataUri = $this->qrisService->generateQrBase64Svg($dynamicPayload);

            // 4. Atomic Database Transaction: Save record + Deduct fee
            return DB::transaction(function () use ($user, $qris, $referenceId, $amount, $fee, $dynamicPayload, $dataUri, $callbackUrl, $request) {
                $generation = QrisGeneration::create([
                    'user_id' => $user->id,
                    'customer_qris_id' => $qris->id,
                    'reference_id' => $referenceId,
                    'amount' => $amount,
                    'fee_charged' => $fee,
                    'dynamic_payload' => $dynamicPayload,
                    'qr_image_path' => $dataUri,
                    'callback_url' => $callbackUrl,
                    'status' => QrisStatus::Pending,
                    'ip_address' => $request->ip(),
                    'user_agent' => substr((string) $request->userAgent(), 0, 255),
                    'created_at' => now(),
                ]);

                // Auto-register callback URL for the merchant if provided
                if ($callbackUrl) {
                    MerchantWebhook::firstOrCreate(
                        [
                            'user_id' => $user->id,
                            'webhook_url' => $callbackUrl,
                        ],
                        [
                            'secret_key' => 'whsec_'.Str::random(32),
                            'is_active' => true,
                        ]
                    );
                }

                // Atomically deduct balance with row lock
                $this->walletService->deductGenerateFee($user, $fee, $generation);

                $remainingBalance = (float) $user->wallet()->value('balance');

                return response()->json([
                    'success' => true,
                    'message' => 'QRIS Dinamis berhasil di-generate',
                    'data' => [
                        'id' => $generation->id,
                        'reference_id' => $generation->reference_id,
                        'invoice_number' => $generation->reference_id,
                        'order_id' => $generation->reference_id,
                        'qris_code_used' => $qris->qris_code,
                        'merchant_name' => $qris->merchant_name,
                        'amount' => $amount,
                        'fee_charged' => $fee,
                        'remaining_balance' => $remainingBalance,
                        'qr_string' => $dynamicPayload,
                        'qr_image_data_uri' => $dataUri,
                        'callback_url' => $generation->callback_url,
                        'status' => $generation->status->value,
                        'created_at' => $generation->created_at->toIso8601String(),
                    ],
                ], 200);
            });
        } catch (InsufficientBalanceException $e) {
            return response()->json([
                'success' => false,
                'error_code' => 'INSUFFICIENT_BALANCE',
                'message' => $e->getMessage(),
                'current_balance' => $e->currentBalance,
                'required_fee' => $e->requiredFee,
            ], 402);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'error_code' => 'QRIS_GENERATION_FAILED',
                'message' => 'Gagal memproses pembuatan QRIS: '.$e->getMessage(),
            ], 500);
        }
    }
}
