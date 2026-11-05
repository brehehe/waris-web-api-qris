<?php

namespace App\Exceptions;

use Exception;

class InsufficientBalanceException extends Exception
{
    public function __construct(
        public float $currentBalance = 0.0,
        public float $requiredFee = 0.0,
        string $message = 'Saldo dompet tidak mencukupi untuk biaya transaksi generate QRIS.'
    ) {
        parent::__construct($message, 402);
    }
}
