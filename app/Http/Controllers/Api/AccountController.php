<?php

namespace App\Http\Controllers\Api;

use App\Enums\QrisStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ApiKey;
use App\Models\CustomerQris;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Services\WebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountController extends Controller
{
    public function __construct(
        protected ?WebhookService $webhookService = null
    ) {
        $this->webhookService = $webhookService ?? app(WebhookService::class);
    }

    /**
     * Get merchant's balance and fee tariff summary.
     */
    public function balance(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $balance = (float) ($user->wallet?->balance ?? 0.0);
        $fee = $user->getActiveFee();
        $remainingGens = $fee > 0 ? (int) floor($balance / $fee) : 0;
        $activeQrisCount = CustomerQris::where('user_id', $user->id)->where('is_active', true)->count();

        return response()->json([
            'success' => true,
            'data' => [
                'merchant_id' => $user->id,
                'merchant_name' => $user->name,
                'balance' => $balance,
                'fee_per_generate' => $fee,
                'estimated_remaining_generations' => $remainingGens,
                'active_qris_count' => $activeQrisCount,
            ],
        ]);
    }

    /**
     * Get list of merchant's registered QRIS codes.
     */
    public function qrisList(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $list = CustomerQris::where('user_id', $user->id)
            ->select(['id', 'qris_code', 'label', 'merchant_name', 'nmid', 'merchant_city', 'is_active', 'created_at'])
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $list,
        ]);
    }

    /**
     * Get paginated transaction history.
     */
    public function transactions(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $limit = min((int) $request->input('limit', 20), 100);

        $transactions = QrisGeneration::with('customerQris:id,qris_code,label')
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->paginate($limit);

        return response()->json([
            'success' => true,
            'data' => $transactions->items(),
            'meta' => [
                'current_page' => $transactions->currentPage(),
                'last_page' => $transactions->lastPage(),
                'total' => $transactions->total(),
            ],
        ]);
    }

    /**
     * Check transaction status by reference ID, invoice number, or order ID.
     */
    public function checkStatus(Request $request, ?string $referenceId = null): JsonResponse
    {
        $ref = trim((string) ($referenceId
            ?: $request->input('reference_id')
            ?: $request->input('trx')
            ?: $request->input('invoice')
            ?: $request->input('order_id')
            ?: ''));

        if (empty($ref)) {
            return response()->json([
                'success' => false,
                'error_code' => 'MISSING_REFERENCE_ID',
                'message' => 'Parameter reference_id, trx, atau invoice wajib disertakan.',
            ], 400);
        }

        $query = QrisGeneration::with(['customerQris:id,qris_code,label,merchant_name,merchant_city', 'user:id,name,email']);

        // Check if caller provides API key header
        $apiKey = $request->header('X-API-KEY') ?: $request->bearerToken();
        if ($apiKey) {
            $keyRecord = ApiKey::where('api_key', trim((string) $apiKey))->where('is_active', true)->first();
            if (! $keyRecord || ! $keyRecord->user || ! $keyRecord->user->is_active) {
                return response()->json([
                    'success' => false,
                    'error_code' => 'INVALID_API_KEY',
                    'message' => 'API Key tidak valid atau tidak aktif.',
                ], 401);
            }

            // If caller is merchant role, limit lookup to merchant's transactions
            if ($keyRecord->user->role === UserRole::Customer) {
                $query->where('user_id', $keyRecord->user->id);
            }
        }

        /** @var ?QrisGeneration $generation */
        $generation = $query->where('reference_id', $ref)->first();

        if (! $generation) {
            $generation = $query->whereRaw('LOWER(reference_id) = ?', [strtolower($ref)])->first();
        }

        if (! $generation) {
            return response()->json([
                'success' => false,
                'error_code' => 'TRANSACTION_NOT_FOUND',
                'message' => "Transaksi dengan nomor invoice/reference_id '{$ref}' tidak ditemukan.",
            ], 404);
        }

        $isPaid = $generation->status === QrisStatus::Paid;

        return response()->json([
            'success' => true,
            'message' => $isPaid ? 'Transaksi telah LUNAS.' : 'Transaksi menunggu pembayaran.',
            'data' => [
                'reference_id' => $generation->reference_id,
                'invoice_number' => $generation->reference_id,
                'order_id' => $generation->reference_id,
                'trx' => $generation->reference_id,
                'amount' => (float) $generation->amount,
                'fee_charged' => (float) $generation->fee_charged,
                'status' => strtoupper($generation->status->value),
                'status_lower' => strtolower($generation->status->value),
                'is_paid' => $isPaid,
                'paid_at' => $generation->paid_at?->toIso8601String(),
                'merchant_name' => $generation->customerQris?->merchant_name ?? ($generation->user?->name ?? 'WARIS MERCHANT'),
                'qris_code' => $generation->customerQris?->qris_code ?? 'QRIS',
                'created_at' => $generation->created_at?->toIso8601String(),
            ],
        ], 200);
    }

    /**
     * Resend webhook notification for a given reference ID.
     */
    public function resendWebhook(Request $request, ?string $referenceId = null): JsonResponse
    {
        $ref = trim((string) ($referenceId ?: $request->input('reference_id') ?: $request->input('trx') ?: ''));

        if (empty($ref)) {
            return response()->json([
                'success' => false,
                'error_code' => 'MISSING_REFERENCE_ID',
                'message' => 'Parameter reference_id wajib disertakan.',
            ], 400);
        }

        /** @var User $user */
        $user = $request->user();

        $generation = QrisGeneration::where('reference_id', $ref);
        if ($user && $user->role === UserRole::Customer) {
            $generation->where('user_id', $user->id);
        }

        $record = $generation->first();

        if (! $record) {
            return response()->json([
                'success' => false,
                'error_code' => 'TRANSACTION_NOT_FOUND',
                'message' => "Transaksi '{$ref}' tidak ditemukan.",
            ], 404);
        }

        $this->webhookService->dispatchPaymentReceived($record, 'API_RESEND');

        return response()->json([
            'success' => true,
            'message' => "Webhook untuk transaksi '{$ref}' telah berhasil diantrekan.",
            'data' => [
                'reference_id' => $record->reference_id,
                'status' => strtoupper($record->status->value),
                'amount' => (float) $record->amount,
            ],
        ]);
    }
}
