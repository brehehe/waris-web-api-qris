<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ListenerDevice extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'user_id',
        'device_name',
        'pairing_code',
        'device_token',
        'device_model',
        'android_version',
        'is_online',
        'battery_level',
        'is_charging',
        'network_type',
        'signal_dbm',
        'ping_ms',
        'last_heartbeat_at',
        'assigned_qris_codes',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_online' => 'boolean',
            'is_charging' => 'boolean',
            'is_active' => 'boolean',
            'assigned_qris_codes' => 'array',
            'last_heartbeat_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(ListenerNotification::class);
    }
}
