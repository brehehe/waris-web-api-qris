<?php

namespace App\Services;

class NotificationParserService
{
    /**
     * Parse raw notification text and extract bank, amount, sender, and validity.
     *
     * @return array{
     *     bank_name: string,
     *     amount: float,
     *     sender_info: ?string,
     *     is_valid_payment: bool
     * }
     */
    public function parse(string $rawText, ?string $packageName = null): array
    {
        $text = trim($rawText);
        $bankName = 'QRIS';
        $sender = null;
        $amount = 0.0;

        // Detect Bank / E-Wallet from Package Name or Text
        $pkg = strtolower($packageName ?? '');
        $lower = strtolower($text);

        if (str_contains($pkg, 'shopee') || str_contains($lower, 'shopee')) {
            $bankName = 'SHOPEEPAY';
        } elseif (str_contains($pkg, 'bca') || str_contains($lower, 'bca')) {
            $bankName = 'BCA';
        } elseif (str_contains($pkg, 'mandiri') || str_contains($pkg, 'bmri') || str_contains($lower, 'mandiri') || str_contains($lower, 'livin')) {
            $bankName = 'MANDIRI';
        } elseif (str_contains($pkg, 'bri') || str_contains($lower, 'bri') || str_contains($lower, 'brimo')) {
            $bankName = 'BRI';
        } elseif (str_contains($pkg, 'bni') || str_contains($lower, 'bni')) {
            $bankName = 'BNI';
        } elseif (str_contains($pkg, 'gojek') || str_contains($pkg, 'gobiz') || str_contains($lower, 'gopay')) {
            $bankName = 'GOPAY';
        } elseif (str_contains($pkg, 'dana') || str_contains($lower, 'dana')) {
            $bankName = 'DANA';
        } elseif (str_contains($pkg, 'ovo') || str_contains($lower, 'ovo')) {
            $bankName = 'OVO';
        } elseif (str_contains($pkg, 'seabank') || str_contains($lower, 'seabank')) {
            $bankName = 'SEABANK';
        }

        // Extract Amount: look for Rp, IDR, or numeric amounts
        if (preg_match('/(?:rp|idr)\.?\s*([0-9\.,]+)/i', $text, $matches)) {
            $amount = $this->cleanAmountString($matches[1]);
        } elseif (preg_match('/sebesar\s+([0-9\.,]+)/i', $text, $matches)) {
            $amount = $this->cleanAmountString($matches[1]);
        }

        // Extract Sender info
        if (preg_match('/dari\s+([A-Za-z0-9\s\.\-_\(\)]+?)(?:\.|\s+via|\s+sebesar|\s+saldo|\s+di|$)/i', $text, $matches)) {
            $sender = trim($matches[1]);
        }

        return [
            'bank_name' => $bankName,
            'amount' => $amount,
            'sender_info' => $sender,
            'is_valid_payment' => ($amount > 0),
        ];
    }

    /**
     * Parse Indonesian number format into standard float.
     * Handles: "50.000", "50,000", "50.000,00", "1", "100"
     */
    public function cleanAmountString(string $val): float
    {
        $val = trim($val);
        // Remove trailing cents like ,00 or .00
        $val = preg_replace('/[,.]00$/', '', $val);

        if (substr_count($val, '.') > 0 && substr_count($val, ',') === 0) {
            $val = str_replace('.', '', $val);
        } elseif (substr_count($val, ',') > 0 && substr_count($val, '.') === 0) {
            $val = str_replace(',', '', $val);
        } elseif (substr_count($val, '.') > 0 && substr_count($val, ',') > 0) {
            $val = str_replace('.', '', $val);
            $val = str_replace(',', '.', $val);
        }

        return (float) $val;
    }
}
