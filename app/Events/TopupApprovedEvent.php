<?php

namespace App\Events;

use App\Models\TopupRequest;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TopupApprovedEvent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public TopupRequest $topup,
        public float $newBalance
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('merchant.'.$this->topup->user_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'topup.approved';
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->topup->id,
            'invoice_number' => $this->topup->invoice_number,
            'amount' => (float) $this->topup->amount,
            'balance' => $this->newBalance,
            'status' => 'approved',
            'approved_at' => now()->toIso8601String(),
        ];
    }
}
