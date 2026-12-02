<?php

use App\Enums\QrisStatus;
use App\Enums\TopupStatus;
use App\Enums\UserRole;
use App\Models\CustomerQris;
use App\Models\ListenerDevice;
use App\Models\QrisGeneration;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\Wallet;
use App\Services\NotificationParserService;
use App\Services\WalletService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

it('parses shopee partner and various indonesian bank notifications accurately', function () {
    $parser = app(NotificationParserService::class);

    $shopee = $parser->parse(
        'Pembayaran QRIS sebesar Rp15.500 berhasil diterima dari BUDI SANTOSO',
        'com.shopee.sz.partner'
    );
    expect($shopee['bank_name'])->toBe('SHOPEEPAY')
        ->and($shopee['amount'])->toBe(15500.0)
        ->and($shopee['sender_info'])->toBe('BUDI SANTOSO')
        ->and($shopee['is_valid_payment'])->toBeTrue();

    $gobiz = $parser->parse(
        'GoBiz: Kamu menerima pembayaran QRIS Rp 75.000 melalui GoPay',
        'com.gojek.gobiz'
    );
    expect($gobiz['bank_name'])->toBe('GOBIZ')
        ->and($gobiz['amount'])->toBe(75000.0);

    $bsi = $parser->parse(
        'BYOND BSI: Transfer masuk IDR 120.000,00 dari SITI AMINAH',
        'com.bsm.activity2'
    );
    expect($bsi['bank_name'])->toBe('BSI')
        ->and($bsi['amount'])->toBe(120000.0)
        ->and($bsi['sender_info'])->toBe('SITI AMINAH');
});

it('verifies listener status and auto-matches shopee partner notification to pending qris', function () {
    $merchant = User::factory()->create([
        'role' => UserRole::Customer,
        'is_active' => true,
    ]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 50000]);

    $qris = CustomerQris::create([
        'user_id' => $merchant->id,
        'qris_code' => 'QRS-TEST-01',
        'label' => 'Kasir Utama',
        'raw_static_payload' => '00020101021126590014ID.CO.QRIS.WWW5204581253033605802ID5910TOKO DEMO6007JAKARTA6304ABCD',
        'merchant_name' => 'TOKO DEMO',
        'is_active' => true,
    ]);

    $generation = QrisGeneration::create([
        'user_id' => $merchant->id,
        'customer_qris_id' => $qris->id,
        'reference_id' => 'INV-SP-001',
        'amount' => 25500,
        'fee_charged' => 100,
        'dynamic_payload' => '000201010212...',
        'status' => QrisStatus::Pending,
        'created_at' => now(),
    ]);

    $device = ListenerDevice::create([
        'user_id' => $merchant->id,
        'device_name' => 'Flutter Kasir',
        'pairing_code' => 'FLUT01',
        'device_token' => 'tok_'.Str::random(32),
        'is_online' => true,
        'is_active' => true,
    ]);

    $this->withHeaders(['X-DEVICE-TOKEN' => $device->device_token])
        ->getJson('/api/v1/listener/status')
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.device_name', 'Flutter Kasir')
        ->assertJsonPath('data.merchant_balance', 50000);

    $this->withHeaders(['X-DEVICE-TOKEN' => $device->device_token])
        ->postJson('/api/v1/listener/notify', [
            'package_name' => 'com.shopee.sz.partner',
            'raw_notification_text' => 'Shopee Partner: Pembayaran QRIS sebesar Rp25.500 berhasil diterima',
        ])
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('match_status', 'matched')
        ->assertJsonPath('match_type', 'qris_generation')
        ->assertJsonPath('matched_reference_id', 'INV-SP-001')
        ->assertJsonPath('bank_name', 'SHOPEEPAY')
        ->assertJsonPath('amount', 25500);

    expect($generation->fresh()->status)->toBe(QrisStatus::Paid);
});

it('prevents double crediting when approveTopup is called twice', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    $wallet = Wallet::create(['user_id' => $merchant->id, 'balance' => 10000]);

    $topup = TopupRequest::create([
        'invoice_number' => 'INV-TOPUP-IDEMP-01',
        'user_id' => $merchant->id,
        'amount' => 50000,
        'unique_code' => 123,
        'total_pay' => 50123,
        'payment_method' => 'qris',
        'status' => TopupStatus::Pending,
    ]);

    $walletService = app(WalletService::class);
    $walletService->approveTopup($topup, $admin);
    $walletService->approveTopup($topup->fresh(), $admin);

    expect((float) $wallet->fresh()->balance)->toBe(60000.0);
});

it('deduplicates retried notifications with identical timestamp from offline queue', function () {
    $merchant = User::factory()->create([
        'role' => UserRole::Customer,
        'is_active' => true,
    ]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 50000]);

    $qris = CustomerQris::create([
        'user_id' => $merchant->id,
        'qris_code' => 'QRS-DEDUP-01',
        'label' => 'Kasir Dedup',
        'raw_static_payload' => '00020101021126590014ID.CO.QRIS.WWW5204581253033605802ID5910TOKO DEMO6007JAKARTA6304ABCD',
        'merchant_name' => 'TOKO DEMO',
        'is_active' => true,
    ]);

    QrisGeneration::create([
        'user_id' => $merchant->id,
        'customer_qris_id' => $qris->id,
        'reference_id' => 'INV-DEDUP-01',
        'amount' => 15000,
        'fee_charged' => 100,
        'dynamic_payload' => '000201010212...',
        'status' => QrisStatus::Pending,
        'created_at' => now(),
    ]);

    $device = ListenerDevice::create([
        'user_id' => $merchant->id,
        'device_name' => 'HP Kasir',
        'pairing_code' => 'DEDUP1',
        'device_token' => 'tok_'.Str::random(32),
        'is_online' => true,
        'is_active' => true,
    ]);

    $ts = now()->getTimestampMs();
    $payload = [
        'package_name' => 'com.shopee.sz.partner',
        'raw_notification_text' => 'Shopee Partner: Pembayaran QRIS sebesar Rp15.000 berhasil diterima',
        'notification_timestamp' => $ts,
    ];

    $first = $this->withHeaders(['X-DEVICE-TOKEN' => $device->device_token])
        ->postJson('/api/v1/listener/notify', $payload)
        ->assertOk()
        ->json('notification_id');

    $second = $this->withHeaders(['X-DEVICE-TOKEN' => $device->device_token])
        ->postJson('/api/v1/listener/notify', $payload)
        ->assertOk()
        ->json('notification_id');

    expect($second)->toBe($first);
});
