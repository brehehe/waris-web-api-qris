<?php

namespace App\Models;

use App\Enums\QrisStatus;
use App\Services\QrisService;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QrisGeneration extends Model
{
    use HasFactory, HasUuids;

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'customer_qris_id',
        'reference_id',
        'amount',
        'fee_charged',
        'dynamic_payload',
        'qr_image_path',
        'callback_url',
        'status',
        'paid_at',
        'ip_address',
        'user_agent',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'fee_charged' => 'decimal:2',
            'status' => QrisStatus::class,
            'paid_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    /**
     * Ensure qr_image_path is always present, fallback to generating from dynamic_payload.
     */
    protected function qrImagePath(): Attribute
    {
        return Attribute::make(
            get: function (?string $value, array $attributes) {
                if (! empty($value)) {
                    return $value;
                }

                if (! empty($attributes['dynamic_payload'])) {
                    return app(QrisService::class)->generateQrBase64Svg($attributes['dynamic_payload']);
                }

                return null;
            }
        );
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function customerQris(): BelongsTo
    {
        return $this->belongsTo(CustomerQris::class, 'customer_qris_id');
    }

    public function webhookDeliveries(): HasMany
    {
        return $this->hasMany(WebhookDelivery::class);
    }
}
