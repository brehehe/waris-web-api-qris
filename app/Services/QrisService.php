<?php

namespace App\Services;

use chillerlan\QRCode\QRCode;
use chillerlan\QRCode\QROptions;
use InvalidArgumentException;

class QrisService
{
    /**
     * Parse raw EMVCo QRIS string into structured tags and metadata.
     *
     * @return array{
     *     tags: array<string, string>,
     *     merchant_name: ?string,
     *     merchant_city: ?string,
     *     postal_code: ?string,
     *     mcc: ?string,
     *     currency: ?string,
     *     nmid: ?string,
     *     is_valid_crc: bool
     * }
     */
    public function parse(string $raw): array
    {
        $raw = trim($raw);
        if (strlen($raw) < 20) {
            throw new InvalidArgumentException('String QRIS terlalu pendek atau tidak valid.');
        }

        $tags = [];
        $length = strlen($raw);
        $pointer = 0;

        while ($pointer < $length) {
            if ($pointer + 4 > $length) {
                break;
            }

            $tag = substr($raw, $pointer, 2);
            $valLen = (int) substr($raw, $pointer + 2, 2);
            $pointer += 4;

            if ($pointer + $valLen > $length) {
                $val = substr($raw, $pointer);
                $tags[$tag] = $val;
                break;
            }

            $val = substr($raw, $pointer, $valLen);
            $tags[$tag] = $val;
            $pointer += $valLen;
        }

        // Validate CRC16 if tag 63 exists
        $isValidCrc = false;
        if (isset($tags['63'])) {
            $dataWithoutCrc = substr($raw, 0, strrpos($raw, '6304') + 4);
            $expectedCrc = strtoupper($tags['63']);
            $calculatedCrc = $this->calculateCrc16($dataWithoutCrc);
            $isValidCrc = ($expectedCrc === $calculatedCrc);
        }

        // Extract NMID from merchant account information (tags 26 to 51)
        $nmid = null;
        for ($i = 26; $i <= 51; $i++) {
            $tagKey = str_pad((string) $i, 2, '0', STR_PAD_LEFT);
            if (isset($tags[$tagKey])) {
                $subRaw = $tags[$tagKey];
                $subLen = strlen($subRaw);
                $p = 0;
                while ($p + 4 <= $subLen) {
                    $sLen = (int) substr($subRaw, $p + 2, 2);
                    $p += 4;
                    if ($p + $sLen <= $subLen) {
                        $sVal = substr($subRaw, $p, $sLen);
                        if (preg_match('/^ID\d{10,16}$/i', $sVal)) {
                            $nmid = strtoupper($sVal);
                            break 2;
                        }
                    }
                    $p += $sLen;
                }

                if (! $nmid && preg_match('/(ID\d{11,15})/i', $subRaw, $matches)) {
                    $nmid = strtoupper($matches[1]);
                    break;
                }
            }
        }

        return [
            'tags' => $tags,
            'merchant_name' => $tags['59'] ?? null,
            'merchant_city' => $tags['60'] ?? null,
            'postal_code' => $tags['61'] ?? null,
            'mcc' => $tags['52'] ?? null,
            'currency' => $tags['53'] ?? '360',
            'nmid' => $nmid,
            'is_valid_crc' => $isValidCrc,
        ];
    }

    /**
     * Convert static QRIS payload into a dynamic QRIS payload with custom transaction amount.
     * Preserves all original merchant account info, terminal IDs (Tag 62), and EMVCo tags.
     */
    public function convertToDynamic(string $staticPayload, float $amount, ?string $referenceId = null): string
    {
        if ($amount <= 0) {
            throw new InvalidArgumentException('Nominal transaksi harus lebih besar dari 0.');
        }

        $staticPayload = trim($staticPayload);

        // Strip old CRC (Tag 63)
        $pos6304 = strrpos($staticPayload, '6304');
        if ($pos6304 !== false) {
            $base = substr($staticPayload, 0, $pos6304);
        } else {
            $base = substr($staticPayload, 0, -4);
        }

        // Tag 01: Set Point of Initiation Method from Static ('11') to Dynamic ('12')
        if (str_contains($base, '010211')) {
            $pos01 = strpos($base, '010211');
            $base = substr_replace($base, '010212', $pos01, 6);
        }

        // Tag 54: Transaction Amount
        $formattedAmount = (floor($amount) == $amount) ? (string) ((int) $amount) : number_format($amount, 2, '.', '');
        $tag54 = '54'.str_pad((string) strlen($formattedAmount), 2, '0', STR_PAD_LEFT).$formattedAmount;

        // Check if Tag 54 already exists in $base (between Currency 5303360 and Country 5802ID)
        if (preg_match('/(?<=5303360)54\d{2}[0-9.]+(?=5802ID)/', $base, $matches)) {
            $base = str_replace($matches[0], $tag54, $base);
        } elseif (str_contains($base, '5802ID')) {
            // Standard Indonesian QRIS insertion point: right before '5802ID' (Country Code Tag 58)
            $parts = explode('5802ID', $base, 2);
            $base = $parts[0].$tag54.'5802ID'.$parts[1];
        } else {
            // Fallback: parse tags and reconstruct while strictly preserving all original tags
            $parsed = $this->parse($staticPayload);
            $tags = $parsed['tags'];
            $tags['01'] = '12';
            $tags['54'] = $formattedAmount;
            unset($tags['63']);

            $orderedKeys = array_keys($tags);
            sort($orderedKeys);

            $base = '';
            foreach ($orderedKeys as $key) {
                $val = $tags[$key];
                $len = str_pad((string) strlen($val), 2, '0', STR_PAD_LEFT);
                $base .= $key.$len.$val;
            }
        }

        // Calculate and append CRC-16 Checksum with Tag 63
        $baseWith6304 = $base.'6304';
        $crc = $this->calculateCrc16($baseWith6304);

        return $baseWith6304.$crc;
    }

    /**
     * Calculate CRC-16/CCITT-FALSE checksum for EMVCo QR code.
     */
    public function calculateCrc16(string $data): string
    {
        $crc = 0xFFFF;
        $length = strlen($data);

        for ($i = 0; $i < $length; $i++) {
            $crc ^= (ord($data[$i]) << 8);
            for ($j = 0; $j < 8; $j++) {
                if (($crc & 0x8000) !== 0) {
                    $crc = (($crc << 1) ^ 0x1021) & 0xFFFF;
                } else {
                    $crc = ($crc << 1) & 0xFFFF;
                }
            }
        }

        return strtoupper(str_pad(dechex($crc), 4, '0', STR_PAD_LEFT));
    }

    /**
     * Generate Base64 Data URI SVG for QR Code.
     */
    public function generateQrBase64Svg(string $payload): string
    {
        $options = new QROptions([
            'addQuietzone' => true,
        ]);

        return (new QRCode($options))->render($payload);
    }

    /**
     * Attempt to decode an EMVCo QR code string from an image file path.
     */
    public function decodeFromImage(string $filePath): ?string
    {
        if (! file_exists($filePath)) {
            return null;
        }

        try {
            $result = (string) (new QRCode)->readFromFile($filePath);
            $clean = trim($result);
            if (strlen($clean) >= 20) {
                if (str_starts_with($clean, '000201')) {
                    return $clean;
                }
                $pos = strpos($clean, '000201');
                if ($pos !== false) {
                    return substr($clean, $pos);
                }

                return $clean;
            }
        } catch (\Throwable) {
            // Ignore decoding failure
        }

        return null;
    }

    /**
     * Generate Raw SVG Markup for QR Code.
     */
    public function generateQrSvg(string $payload): string
    {
        $dataUri = $this->generateQrBase64Svg($payload);
        $base64Part = substr($dataUri, strpos($dataUri, ',') + 1);

        return base64_decode($base64Part);
    }
}
