<?php

namespace App\Jobs;

use App\Enums\WebhookDeliveryStatus;
use App\Events\WebhookDeliveredEvent;
use App\Models\MerchantWebhook;
use App\Models\QrisGeneration;
use App\Models\WebhookDelivery;
use Exception;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class DispatchMerchantWebhookJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 5;

    public array $backoff = [10, 60, 300, 900, 3600];

    public function __construct(
        public MerchantWebhook $merchantWebhook,
        public QrisGeneration $generation,
        public array $eventData,
        public ?WebhookDelivery $delivery = null
    ) {}

    public function handle(): void
    {
        $payloadJson = json_encode($this->eventData, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        $signature = hash_hmac('sha256', $payloadJson, $this->merchantWebhook->secret_key);

        if (! $this->delivery) {
            $this->delivery = WebhookDelivery::create([
                'merchant_webhook_id' => $this->merchantWebhook->id,
                'qris_generation_id' => $this->generation->id,
                'payload' => $payloadJson,
                'attempt_count' => $this->attempts(),
                'delivery_status' => WebhookDeliveryStatus::Retrying,
            ]);
        } else {
            $this->delivery->update([
                'attempt_count' => $this->attempts(),
            ]);
        }

        try {
            $response = Http::timeout(10)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json',
                    'X-WARIS-SIGNATURE' => $signature,
                    'X-WARIS-Signature' => $signature,
                    'X-WARIS-EVENT' => 'payment.received',
                ])
                ->post($this->merchantWebhook->webhook_url, $this->eventData);

            $isSuccess = $response->successful();

            $this->delivery->update([
                'response_status' => $response->status(),
                'response_body' => substr($response->body(), 0, 1000),
                'delivery_status' => $isSuccess ? WebhookDeliveryStatus::Success : WebhookDeliveryStatus::Failed,
                'delivered_at' => $isSuccess ? now() : null,
            ]);

            try {
                broadcast(new WebhookDeliveredEvent($this->delivery, $this->merchantWebhook->user_id));
            } catch (\Throwable) {
                // Ignore if broadcasting is offline
            }

            if (! $isSuccess) {
                throw new Exception("Webhook endpoint returned status code: {$response->status()}");
            }
        } catch (Exception $e) {
            Log::warning("Gagal mengirim webhook ke {$this->merchantWebhook->webhook_url}: {$e->getMessage()}");

            $this->delivery->update([
                'delivery_status' => ($this->attempts() >= $this->tries) ? WebhookDeliveryStatus::Failed : WebhookDeliveryStatus::Retrying,
                'response_body' => $this->delivery->response_body ?: substr($e->getMessage(), 0, 500),
            ]);

            throw $e;
        }
    }
}
