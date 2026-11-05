<?php

namespace App\Enums;

enum WebhookDeliveryStatus: string
{
    case Success = 'success';
    case Failed = 'failed';
    case Retrying = 'retrying';

    public function label(): string
    {
        return match ($this) {
            self::Success => 'Berhasil Terkirim',
            self::Failed => 'Gagal Terkirim',
            self::Retrying => 'Sedang Mencoba Ulang',
        };
    }
}
