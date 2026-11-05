<?php

namespace App\Enums;

enum WalletTransactionType: string
{
    case Credit = 'credit';
    case Debit = 'debit';
    case Refund = 'refund';

    public function label(): string
    {
        return match ($this) {
            self::Credit => 'Saldo Masuk (Topup)',
            self::Debit => 'Biaya Generate (Potongan)',
            self::Refund => 'Pengembalian Dana (Refund)',
        };
    }
}
