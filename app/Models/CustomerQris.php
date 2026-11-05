<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CustomerQris extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $table = 'customer_qris';

    protected $fillable = [
        'user_id',
        'qris_code',
        'label',
        'raw_static_payload',
        'merchant_name',
        'nmid',
        'merchant_city',
        'postal_code',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function generations(): HasMany
    {
        return $this->hasMany(QrisGeneration::class, 'customer_qris_id');
    }
}
