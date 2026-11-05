<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\ApiKey;
use App\Models\CustomerQris;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\Wallet;
use App\Services\QrisService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $qrisService = app(QrisService::class);

        // 1. System Settings
        SystemSetting::set('default_fee_per_generate', '100.00', 'Tarif standar per transaksi generate QRIS dinamis (Rp)');
        SystemSetting::set('min_topup_amount', '10000.00', 'Minimal deposit topup saldo merchant (Rp)');
        SystemSetting::set('bank_transfer_accounts', [
            [
                'bank' => 'BCA',
                'account_number' => '8012345678',
                'account_name' => 'PT WARIS DIGITAL INDONESIA',
            ],
            [
                'bank' => 'Mandiri',
                'account_number' => '1370098765432',
                'account_name' => 'PT WARIS DIGITAL INDONESIA',
            ],
        ], 'Daftar rekening bank deposit manual');

        // 2. Admin User
        User::firstOrCreate(
            ['email' => 'admin@waris.id'],
            [
                'name' => 'Administrator WARIS',
                'phone' => '081234567890',
                'password' => Hash::make('password'),
                'role' => UserRole::Admin,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // 3. Customer Merchant User
        /** @var User $merchant */
        $merchant = User::firstOrCreate(
            ['email' => 'merchant@waris.id'],
            [
                'name' => 'Budi Santoso (Merchant Demo)',
                'phone' => '089876543210',
                'password' => Hash::make('password'),
                'role' => UserRole::Customer,
                'custom_fee_per_generate' => null,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // 4. Inisialisasi Dompet Saldo & Transaksi Awal Merchant
        $wallet = Wallet::firstOrCreate(
            ['user_id' => $merchant->id],
            ['balance' => 100000.00]
        );

        // 5. Default API Key Merchant
        ApiKey::firstOrCreate(
            ['api_key' => 'wrs_live_demo1234567890abcdef'],
            [
                'user_id' => $merchant->id,
                'name' => 'Production Key',
                'api_secret_hash' => hash('sha256', 'wrs_sec_demo0987654321fedcba'),
                'is_active' => true,
            ]
        );

        // 6. QRIS Statis Awal Merchant (Multi-QRIS)
        // BCA Static
        $accountInfoBca = '0016ID.CO.QRIS.WWW01189360091800000123450215ID1020000012345';
        $tag26Bca = '26'.str_pad((string) strlen($accountInfoBca), 2, '0', STR_PAD_LEFT).$accountInfoBca;
        $rawBcaWithoutCrc = '000201010211'.$tag26Bca.'5204581253033605802ID5923WARUNG MAKMUR SEJAHTERA6007JAKARTA6105123406304';
        $bcaPayload = $rawBcaWithoutCrc.$qrisService->calculateCrc16($rawBcaWithoutCrc);

        CustomerQris::firstOrCreate(
            [
                'user_id' => $merchant->id,
                'qris_code' => 'QRS-BCA-01',
            ],
            [
                'label' => 'BCA Rekening Utama Toko',
                'raw_static_payload' => $bcaPayload,
                'merchant_name' => 'WARUNG MAKMUR SEJAHTERA',
                'nmid' => 'ID1020000012345',
                'merchant_city' => 'JAKARTA',
                'postal_code' => '12340',
                'is_active' => true,
            ]
        );

        // Mandiri Static
        $accountInfoMdr = '0016ID.CO.QRIS.WWW01189360091800000543210215ID1020000054321';
        $tag26Mdr = '26'.str_pad((string) strlen($accountInfoMdr), 2, '0', STR_PAD_LEFT).$accountInfoMdr;
        $rawMdrWithoutCrc = '000201010211'.$tag26Mdr.'5204581253033605802ID5919TOKO SERBA ADA MDR6007SURABAYA6105601116304';
        $mdrPayload = $rawMdrWithoutCrc.$qrisService->calculateCrc16($rawMdrWithoutCrc);

        CustomerQris::firstOrCreate(
            [
                'user_id' => $merchant->id,
                'qris_code' => 'QRS-MDR-02',
            ],
            [
                'label' => 'Mandiri Cabang Surabaya',
                'raw_static_payload' => $mdrPayload,
                'merchant_name' => 'TOKO SERBA ADA MDR',
                'nmid' => 'ID1020000054321',
                'merchant_city' => 'SURABAYA',
                'postal_code' => '60111',
                'is_active' => true,
            ]
        );
    }
}
