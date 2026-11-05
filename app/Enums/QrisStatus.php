<?php

namespace App\Enums;

enum QrisStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case Expired = 'expired';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Menunggu Pembayaran',
            self::Paid => 'Terbayar',
            self::Expired => 'Kedaluwarsa',
        };
    }
}
