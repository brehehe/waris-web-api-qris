<?php

namespace App\Services;

use App\Jobs\DispatchMerchantWebhookJob;
use App\Models\MerchantWebhook;
use App\Models\QrisGeneration;
use Illuminate\Support\Str;

class WebhookService
{
    /**
     * Dispatch webhook notification for settled transaction.
     */
    public function dispatchPaymentReceived(QrisGeneration $generation, string $bankSource = 'QRIS'): void
    {
        $user = $generation->user;
        if (! $user) {
            return;
        }

        // If generation has a specific callback_url, prioritize dispatching to that callback URL
        if (! empty($generation->callback_url)) {
            $specificWebhook = MerchantWebhook::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'webhook_url' => trim($generation->callback_url),
                ],
                [
                    'secret_key' => 'whsec_'.Str::random(32),
                    'is_active' => true,
                ]
            );

            $webhooks = $specificWebhook->is_active ? collect([$specificWebhook]) : collect();
        } else {
            $webhooks = MerchantWebhook::where('user_id', $user->id)
                ->where('is_active', true)
                ->get();
        }

        if ($webhooks->isEmpty()) {
            return;
        }

        $eventData = [
            'event' => 'payment.received',
            'action' => 'payment.received',
            'timestamp' => now()->toIso8601String(),
            'data' => [
                'reference_id' => $generation->reference_id,
                'invoice_number' => $generation->reference_id,
                'order_id' => $generation->reference_id,
                'trx' => $generation->reference_id,
                'qris_code' => $generation->customerQris?->qris_code ?? 'QRIS',
                'merchant_name' => $generation->customerQris?->merchant_name ?? ($generation->user?->name ?? 'Merchant'),
                'amount' => (float) $generation->amount,
                'fee_charged' => (float) $generation->fee_charged,
                'bank_source' => $bankSource,
                'bank_sender' => $bankSource,
                'payment_method' => 'QRIS',
                'status' => 'PAID',
                'payment_status' => 'lunas',
                'is_paid' => true,
                'paid_at' => $generation->paid_at?->toIso8601String() ?? now()->toIso8601String(),
                'created_at' => $generation->created_at?->toIso8601String(),
            ],
        ];

        foreach ($webhooks as $webhook) {
            DispatchMerchantWebhookJob::dispatch($webhook, $generation, $eventData)->afterCommit();
        }
    }
}
