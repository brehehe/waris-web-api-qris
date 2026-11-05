<?php

use App\Models\ListenerDevice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed();
});

test('api health endpoint returns 200 ok', function () {
    $response = $this->getJson('/api/v1/health');

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'OK',
            'service' => 'WARIS Dynamic QRIS API Gateway',
        ]);
});

test('api authentication fails when headers are missing', function () {
    $response = $this->getJson('/api/v1/account/balance');

    $response->assertStatus(401)
        ->assertJson([
            'success' => false,
            'error_code' => 'MISSING_API_CREDENTIALS',
        ]);
});

test('merchant can check balance and fee tariff with valid api key', function () {
    $merchant = User::where('email', 'merchant@waris.id')->first();
    $apiKey = $merchant->apiKeys()->first();

    $response = $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
        'X-API-SECRET' => 'wrs_sec_demo0987654321fedcba',
    ])->getJson('/api/v1/account/balance');

    $response->assertStatus(200)
        ->assertJson([
            'success' => true,
            'data' => [
                'merchant_name' => $merchant->name,
                'balance' => 100000.0,
                'fee_per_generate' => 100.0,
            ],
        ]);
});

test('merchant can generate dynamic qris with fee deduction', function () {
    $merchant = User::where('email', 'merchant@waris.id')->first();
    $apiKey = $merchant->apiKeys()->first();
    $initialBalance = (float) $merchant->wallet->balance;

    $response = $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
        'X-API-SECRET' => 'wrs_sec_demo0987654321fedcba',
    ])->postJson('/api/v1/qris/generate', [
        'amount' => 50000,
        'reference_id' => 'ORDER-'.Str::random(8),
        'qris_code' => 'QRS-BCA-01',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'success' => true,
            'data' => [
                'amount' => 50000,
                'fee_charged' => 100,
                'remaining_balance' => $initialBalance - 100,
                'status' => 'pending',
            ],
        ]);

    // Verify balance deduction in wallet
    $merchant->wallet->refresh();
    expect((float) $merchant->wallet->balance)->toBe($initialBalance - 100);
});

test('android listener can pair, send heartbeat and reconcile payment', function () {
    $merchant = User::where('email', 'merchant@waris.id')->first();
    $apiKey = $merchant->apiKeys()->first();

    // 1. Generate QRIS transaction
    $refId = 'ORDER-RECON-'.Str::random(6);
    $genResponse = $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
        'X-API-SECRET' => 'wrs_sec_demo0987654321fedcba',
    ])->postJson('/api/v1/qris/generate', [
        'amount' => 25000,
        'reference_id' => $refId,
        'qris_code' => 'QRS-BCA-01',
    ]);
    $genResponse->assertStatus(200);

    // 2. Create pairing code for device
    $device = ListenerDevice::create([
        'user_id' => $merchant->id,
        'device_name' => 'HP Kasir Test',
        'pairing_code' => 'WRS-TEST',
        'device_token' => 'wrs_dev_token_test_12345',
        'assigned_qris_codes' => ['QRS-BCA-01'],
        'is_active' => true,
    ]);

    // 3. Pair device via API
    $pairResponse = $this->postJson('/api/v1/listener/pair', [
        'pairing_code' => 'WRS-TEST',
        'device_model' => 'Samsung S24',
        'android_version' => 'Android 14',
    ]);
    $pairResponse->assertStatus(200);

    // 4. Send heartbeat
    $heartbeatResponse = $this->withHeaders([
        'X-DEVICE-TOKEN' => 'wrs_dev_token_test_12345',
    ])->postJson('/api/v1/listener/heartbeat', [
        'battery_level' => 88,
        'is_charging' => true,
        'network_type' => 'WIFI',
        'signal_dbm' => -50,
        'ping_ms' => 25,
    ]);
    $heartbeatResponse->assertStatus(200)->assertJson(['status' => 'ONLINE']);

    // 5. Notify incoming payment from BCA
    $notifyResponse = $this->withHeaders([
        'X-DEVICE-TOKEN' => 'wrs_dev_token_test_12345',
    ])->postJson('/api/v1/listener/notify', [
        'package_name' => 'com.bca',
        'bank_name' => 'BCA',
        'amount' => 25000,
        'sender_info' => 'TRANSFER BUDI',
        'raw_notification_text' => 'Transfer Masuk Rp 25.000,00 dari BUDI ke Rek 1234567890',
        'notification_timestamp' => now()->getTimestampMs(),
    ]);

    $notifyResponse->assertStatus(200)
        ->assertJson([
            'success' => true,
            'match_status' => 'matched',
            'matched_reference_id' => $refId,
        ]);
});

test('public or merchant can check transaction status by reference_id or query param', function () {
    $merchant = User::where('email', 'merchant@waris.id')->first();
    $apiKey = $merchant->apiKeys()->first();
    $refId = 'ORDER-STATUS-'.Str::random(6);

    // Generate QRIS
    $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
        'X-API-SECRET' => 'wrs_sec_demo0987654321fedcba',
    ])->postJson('/api/v1/qris/generate', [
        'amount' => 15000,
        'reference_id' => $refId,
        'qris_code' => 'QRS-BCA-01',
        'callback_url' => 'https://example.com/webhook',
    ])->assertOk();

    // Check status via path parameter (public, no API key needed)
    $responsePath = $this->getJson("/api/v1/qris/status/{$refId}");
    $responsePath->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'reference_id' => $refId,
                'invoice_number' => $refId,
                'order_id' => $refId,
                'amount' => 15000,
                'status' => 'PENDING',
                'is_paid' => false,
            ],
        ]);

    // Check status via query parameter ?trx=...
    $responseQuery = $this->getJson("/api/v1/qris/status?trx={$refId}");
    $responseQuery->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'reference_id' => $refId,
                'is_paid' => false,
            ],
        ]);

    // Check status with API Key
    $responseAuth = $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
    ])->getJson("/api/v1/transactions/{$refId}");
    $responseAuth->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'reference_id' => $refId,
            ],
        ]);
});

test('merchant can resend webhook for a transaction via api', function () {
    Http::fake([
        'https://example.com/*' => Http::response(['status' => 'ok'], 200),
    ]);

    $merchant = User::where('email', 'merchant@waris.id')->first();
    $apiKey = $merchant->apiKeys()->first();
    $refId = 'ORDER-RESEND-'.Str::random(6);

    $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
        'X-API-SECRET' => 'wrs_sec_demo0987654321fedcba',
    ])->postJson('/api/v1/qris/generate', [
        'amount' => 10000,
        'reference_id' => $refId,
        'callback_url' => 'https://example.com/webhook',
    ])->assertOk();

    $response = $this->withHeaders([
        'X-API-KEY' => $apiKey->api_key,
    ])->postJson("/api/v1/transactions/{$refId}/resend-webhook");

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'message' => "Webhook untuk transaksi '{$refId}' telah berhasil diantrekan.",
        ]);
});
