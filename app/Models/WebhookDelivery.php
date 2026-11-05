<?php

namespace App\Models;

use App\Enums\WebhookDeliveryStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WebhookDelivery extends Model
{
    use HasFactory, HasUuids;

    public $timestamps = false;

    protected $fillable = [
        'merchant_webhook_id',
        'qris_generation_id',
        'payload',
        'response_status',
        'response_body',
        'attempt_count',
        'delivery_status',
        'delivered_at',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'attempt_count' => 'integer',
            'response_status' => 'integer',
            'delivery_status' => WebhookDeliveryStatus::class,
            'delivered_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function merchantWebhook(): BelongsTo
    {
        return $this->belongsTo(MerchantWebhook::class);
    }

    public function qrisGeneration(): BelongsTo
    {
        return $this->belongsTo(QrisGeneration::class);
    }
}
