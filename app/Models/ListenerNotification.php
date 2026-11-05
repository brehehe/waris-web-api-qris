<?php

namespace App\Models;

use App\Enums\NotificationMatchStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ListenerNotification extends Model
{
    use HasFactory, HasUuids;

    public $timestamps = false;

    protected $fillable = [
        'listener_device_id',
        'package_name',
        'bank_name',
        'amount',
        'sender_info',
        'raw_text',
        'matched_generation_id',
        'match_status',
        'captured_at',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'match_status' => NotificationMatchStatus::class,
            'captured_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function device(): BelongsTo
    {
        return $this->belongsTo(ListenerDevice::class, 'listener_device_id');
    }

    public function matchedGeneration(): BelongsTo
    {
        return $this->belongsTo(QrisGeneration::class, 'matched_generation_id');
    }
}
