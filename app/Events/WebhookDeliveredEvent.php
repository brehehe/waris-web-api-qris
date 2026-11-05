<?php

namespace App\Events;

use App\Models\WebhookDelivery;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class WebhookDeliveredEvent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public WebhookDelivery $delivery,
        public string $userId
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('merchant.'.$this->userId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'webhook.delivered';
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->delivery->id,
            'status' => is_object($this->delivery->delivery_status) ? $this->delivery->delivery_status->value : (string) $this->delivery->delivery_status,
            'response_status' => $this->delivery->response_status,
            'attempt_count' => $this->delivery->attempt_count,
            'delivered_at' => $this->delivery->delivered_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
