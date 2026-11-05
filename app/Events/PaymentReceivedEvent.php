<?php

namespace App\Events;

use App\Models\QrisGeneration;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PaymentReceivedEvent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public QrisGeneration $generation,
        public string $bankSource = 'QRIS'
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('merchant.'.$this->generation->user_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'payment.received';
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->generation->id,
            'reference_id' => $this->generation->reference_id,
            'qris_code' => $this->generation->customerQris?->qris_code ?? 'QRIS',
            'merchant_name' => $this->generation->customerQris?->merchant_name ?? ($this->generation->user?->name ?? 'Merchant'),
            'amount' => (float) $this->generation->amount,
            'bank_source' => $this->bankSource,
            'paid_at' => $this->generation->paid_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
