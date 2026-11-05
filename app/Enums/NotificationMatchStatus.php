<?php

namespace App\Enums;

enum NotificationMatchStatus: string
{
    case Matched = 'matched';
    case Unmatched = 'unmatched';
    case Ignored = 'ignored';

    public function label(): string
    {
        return match ($this) {
            self::Matched => 'Cocok dengan Transaksi',
            self::Unmatched => 'Tidak Cocok / Tidak Ditemukan',
            self::Ignored => 'Diabaikan',
        };
    }
}
