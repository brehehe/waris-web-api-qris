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

        // Detect Bank / E-Wallet / Merchant App from Package Name or Text
        $pkg = strtolower($packageName ?? '');
        $lower = strtolower($text);

        $bankMap = [
            'SHOPEEPAY' => ['shopee', 'shopeepay', 'spay', 'com.shopee'],
            'GOBIZ' => ['gobiz', 'com.gojek.gobiz', 'gopay merchant'],
            'GOPAY' => ['gojek', 'gopay'],
            'DANA' => ['dana', 'id.dana'],
            'OVO' => ['ovo', 'ovo.id'],
            'BCA' => ['bca', 'mybca', 'com.bca', 'merchant bca'],
            'MANDIRI' => ['mandiri', 'bmri', 'livin', 'com.bankmandiri'],
            'BRI' => ['bri', 'brimo', 'brimerchant', 'id.co.bri'],
            'BNI' => ['bni', 'wondr', 'src.com.bni'],
            'SEABANK' => ['seabank'],
            'BSI' => ['bsi', 'byond', 'bank syariah indonesia'],
            'CIMB' => ['cimb', 'octo'],
            'JAGO' => ['jago', 'bank jago'],
            'PERMATA' => ['permata', 'permatamobile'],
            'JENIUS' => ['jenius', 'btpn'],
            'LINKAJA' => ['linkaja'],
            'ASTRA' => ['astrapay'],
        ];

        foreach ($bankMap as $name => $keywords) {
            foreach ($keywords as $kw) {
                if (str_contains($pkg, $kw) || str_contains($lower, $kw)) {
                    $bankName = $name;
                    break 2;
                }
            }
        }

        // Extract Amount: look for Rp, IDR, nominal, sebesar, or menerima Rp...
        if (preg_match('/(?:rp|idr)\.?\s*([0-9]+(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})?)/i', $text, $matches)) {
            $amount = $this->cleanAmountString($matches[1]);
        } elseif (preg_match('/(?:sebesar|nominal|jumlah|senilai)\s+(?:rp\.?\s*)?([0-9]+(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})?)/i', $text, $matches)) {
            $amount = $this->cleanAmountString($matches[1]);
        }

        // Extract Sender info
        if (preg_match('/(?:dari|oleh|pengirim)\s+([A-Za-z0-9\s\.\-_\(\)]+?)(?:\.|\s+via|\s+melalui|\s+sebesar|\s+senilai|\s+saldo|\s+di|\s+ke|$)/i', $text, $matches)) {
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
