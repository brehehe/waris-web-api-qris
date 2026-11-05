<?php

use App\Enums\TopupStatus;
use App\Enums\UserRole;
use App\Models\ListenerDevice;
use App\Models\SystemSetting;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    SystemSetting::set('default_fee_per_generate', '100');
    SystemSetting::set('min_topup_amount', '10000');
    SystemSetting::set('bank_transfer_accounts', json_encode([
        ['bank' => 'BCA', 'account_number' => '1234567890', 'account_holder' => 'PT WARIS GATEWAY'],
    ]));
});

test('public pages are accessible', function () {
    $this->get(route('home'))->assertOk();
    $this->get(route('docs'))->assertOk();
    $this->get(route('login'))->assertOk();
    $this->get(route('register'))->assertOk();
});

test('new merchant can register and is redirected to merchant dashboard', function () {
    $response = $this->post(route('register.post'), [
        'name' => 'Toko Digital Baru',
        'email' => 'tokobaru@waris.id',
        'phone' => '081299998888',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ]);

    $response->assertRedirect(route('merchant.dashboard'));
    $this->assertDatabaseHas('users', ['email' => 'tokobaru@waris.id']);
    $this->assertDatabaseHas('wallets', ['balance' => 0]);
});

test('user can log in with valid credentials and log out', function () {
    $user = User::factory()->create([
        'email' => 'tester@waris.id',
        'password' => bcrypt('password123'),
        'role' => UserRole::Customer,
    ]);

    $response = $this->post(route('login.post'), [
        'email' => 'tester@waris.id',
        'password' => 'password123',
    ]);

    $response->assertRedirect(route('merchant.dashboard'));
    $this->assertAuthenticatedAs($user);

    $this->post(route('logout'))->assertRedirect(route('home'));
    $this->assertGuest();
});

test('authenticated merchant can access merchant portal views', function () {
    $merchant = User::factory()->create([
        'role' => UserRole::Customer,
        'is_active' => true,
    ]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 50000]);

    $this->actingAs($merchant)
        ->get(route('merchant.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Merchant/Dashboard'));

    $this->actingAs($merchant)
        ->get(route('merchant.qris.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Merchant/Qris'));

    $this->actingAs($merchant)
        ->get(route('merchant.listeners.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Merchant/Listeners'));

    $this->actingAs($merchant)
        ->get(route('merchant.billing.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Merchant/Billing'));

    $this->actingAs($merchant)
        ->get(route('merchant.developer.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Merchant/Developer'));
});

test('merchant can store static QRIS', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 10000]);

    $validPayload = '00020101021126590016ID.CO.QRIS.WWW011893600523000001234502150000000000000005204549953033605802ID5914WARIS MERCHANT6007JAKARTA61051234062070703A0163048995';

    $response = $this->from(route('merchant.qris.index'))
        ->actingAs($merchant)
        ->post(route('merchant.qris.store'), [
            'label' => 'Kasir Utama BCA',
            'qris_code' => 'QRS-BCA-01',
            'raw_payload' => $validPayload,
        ]);

    $response->assertRedirect(route('merchant.qris.index'));
    $this->assertDatabaseHas('customer_qris', [
        'user_id' => $merchant->id,
        'qris_code' => 'QRS-BCA-01',
    ]);
});

test('merchant can generate android listener pairing code', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 10000]);

    $response = $this->from(route('merchant.listeners.index'))
        ->actingAs($merchant)
        ->post(route('merchant.listeners.generate_code'), [
            'device_name' => 'HP Kasir Toko A',
        ]);

    $response->assertRedirect(route('merchant.listeners.index'));
    $this->assertDatabaseHas('listener_devices', [
        'user_id' => $merchant->id,
        'device_name' => 'HP Kasir Toko A',
    ]);
});

test('merchant can create topup invoice request', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 0]);

    $response = $this->from(route('merchant.billing.index'))
        ->actingAs($merchant)
        ->post(route('merchant.billing.topup.store'), [
            'amount' => 50000,
            'payment_method' => 'bank_transfer',
        ]);

    $response->assertRedirect(route('merchant.billing.index'));
    $this->assertDatabaseHas('topup_requests', [
        'user_id' => $merchant->id,
        'amount' => 50000,
        'status' => 'pending',
    ]);
});

test('admin can access admin portal views', function () {
    $admin = User::factory()->create([
        'role' => UserRole::Admin,
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Dashboard'));

    $this->actingAs($admin)
        ->get(route('admin.invoices.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Invoices'));

    $this->actingAs($admin)
        ->get(route('admin.payment_links.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/PaymentLinks'));

    $this->actingAs($admin)
        ->get(route('admin.transactions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Transactions'));

    $this->actingAs($admin)
        ->get(route('admin.analytics.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Analytics'));

    $this->actingAs($admin)
        ->get(route('admin.mobile_companion.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/MobileCompanion'));

    $this->actingAs($admin)
        ->get(route('admin.mutations.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Mutations'));

    $this->actingAs($admin)
        ->get(route('admin.merchants.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Merchants'));

    $this->actingAs($admin)
        ->get(route('admin.topups.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Topups'));

    $this->actingAs($admin)
        ->get(route('admin.pricing.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Pricing'));

    $this->actingAs($admin)
        ->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Settings'));
});

test('admin can approve topup and wallet is atomically credited', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    $wallet = Wallet::create(['user_id' => $merchant->id, 'balance' => 10000]);

    $topup = TopupRequest::create([
        'user_id' => $merchant->id,
        'invoice_number' => 'INV-TOPUP-TEST-001',
        'amount' => 50000,
        'unique_code' => 123,
        'total_pay' => 50123,
        'payment_method' => 'bank_transfer',
        'status' => TopupStatus::Pending,
    ]);

    $response = $this->actingAs($admin)->post(route('admin.topups.approve', $topup->id));
    $response->assertRedirect();

    expect($topup->fresh()->status)->toBe(TopupStatus::Approved);
    expect((float) $wallet->fresh()->balance)->toBe(60000.0);
    $this->assertDatabaseHas('wallet_transactions', [
        'wallet_id' => $wallet->id,
        'type' => 'credit',
        'amount' => 50000,
    ]);
});

test('admin can update merchant custom fee', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $merchant = User::factory()->create(['role' => UserRole::Customer]);

    $response = $this->actingAs($admin)->patch(route('admin.merchants.fee', $merchant->id), [
        'custom_fee' => 75,
    ]);

    $response->assertRedirect();
    expect((float) $merchant->fresh()->custom_fee_per_generate)->toBe(75.0);
});

test('admin can update platform settings', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);

    $response = $this->actingAs($admin)->post(route('admin.settings.update'), [
        'default_fee' => 150,
        'min_topup' => 25000,
    ]);

    $response->assertRedirect();
    expect((float) SystemSetting::get('default_fee_per_generate'))->toBe(150.0);
    expect((float) SystemSetting::get('min_topup_amount'))->toBe(25000.0);
});

test('admin can upload official qris topup image and configure qris settings', function () {
    Storage::fake('public');
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $fakeImage = UploadedFile::fake()->image('qris_barcode.png', 400, 400);

    $response = $this->actingAs($admin)->post(route('admin.settings.update'), [
        'default_fee' => 100,
        'min_topup' => 10000,
        'qris_image' => $fakeImage,
        'qris_topup_merchant_name' => 'WARIS PAYMENT GATEWAY',
        'qris_topup_merchant_city' => 'JAKARTA PUSAT',
        'qris_topup_nmid' => 'ID1020000099999',
        'qris_topup_instructions' => 'Scan QRIS via m-banking untuk isi saldo.',
    ]);

    $response->assertRedirect();
    expect(SystemSetting::get('qris_topup_image'))->toContain('admin_qris');
    expect(SystemSetting::get('qris_topup_merchant_name'))->toBe('WARIS PAYMENT GATEWAY');
    expect(SystemSetting::get('qris_topup_nmid'))->toBe('ID1020000099999');
});

test('customer cannot access admin portal (role protection)', function () {
    $merchant = User::factory()->create([
        'role' => UserRole::Customer,
        'is_active' => true,
    ]);

    $this->actingAs($merchant)
        ->get(route('admin.dashboard'))
        ->assertForbidden();
});

test('authenticated customer visiting login or portal is redirected to merchant dashboard', function () {
    $merchant = User::factory()->create([
        'role' => UserRole::Customer,
        'is_active' => true,
    ]);

    $this->actingAs($merchant)
        ->get(route('login'))
        ->assertRedirect(route('merchant.dashboard'));

    $this->actingAs($merchant)
        ->get(route('portal'))
        ->assertRedirect(route('merchant.dashboard'));
});

test('authenticated admin visiting login or portal is redirected to admin dashboard', function () {
    $admin = User::factory()->create([
        'role' => UserRole::Admin,
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->get(route('login'))
        ->assertRedirect(route('admin.dashboard'));

    $this->actingAs($admin)
        ->get(route('portal'))
        ->assertRedirect(route('admin.dashboard'));
});

test('guest visiting portal is redirected to login', function () {
    $this->get(route('portal'))
        ->assertRedirect(route('login'));
});

test('companion app route renders successfully for android companion webview', function () {
    $this->get(route('companion'))
        ->assertOk();
});

test('webhook test receiver endpoint captures test payload successfully', function () {
    $response = $this->withHeader('X-WARIS-Signature', 'sha256=test_signature')
        ->postJson('/api/v1/webhook-test-receiver', [
            'event' => 'payment.received',
            'amount' => 75000,
            'reference_id' => 'INV-TEST-001',
        ]);

    $response->assertOk()
        ->assertJson([
            'status' => 'received',
            'signature_header' => 'sha256=test_signature',
            'received_data' => [
                'event' => 'payment.received',
                'amount' => 75000,
                'reference_id' => 'INV-TEST-001',
            ],
        ]);
});

test('incoming listener notification automatically reconciles and approves topup request', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    $wallet = Wallet::create(['user_id' => $merchant->id, 'balance' => 0]);
    $admin = User::factory()->create(['role' => UserRole::Admin]);

    $topup = TopupRequest::create([
        'invoice_number' => 'INV-TOPUP-TEST-AUTO',
        'user_id' => $merchant->id,
        'amount' => 50000,
        'unique_code' => 342,
        'total_pay' => 50342,
        'payment_method' => 'qris',
        'status' => TopupStatus::Pending,
    ]);

    $device = ListenerDevice::create([
        'user_id' => $admin->id,
        'device_name' => 'Admin EDC Listener',
        'pairing_code' => 'TEST-EDC',
        'device_token' => 'tok_edc_test_12345',
        'is_online' => true,
        'is_active' => true,
    ]);

    $response = $this->withHeader('X-DEVICE-TOKEN', $device->device_token)
        ->postJson('/api/v1/listener/notify', [
            'package_name' => 'com.bca.mobilebanking',
            'bank_name' => 'BCA',
            'amount' => 50342,
            'sender_info' => 'Budi Santoso',
            'raw_notification_text' => '[BCA] Uang Masuk Rp 50.342 dari Budi Santoso',
        ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'match_status' => 'matched',
            'match_type' => 'topup',
            'matched_reference_id' => 'INV-TOPUP-TEST-AUTO',
        ]);

    expect($topup->fresh()->status)->toBe(TopupStatus::Approved);
    expect((float) $wallet->fresh()->balance)->toBe(50000.0);
});

test('merchant can check live status of topup invoice', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 50000]);

    $topup = TopupRequest::create([
        'invoice_number' => 'INV-CHECK-001',
        'user_id' => $merchant->id,
        'amount' => 50000,
        'unique_code' => 123,
        'total_pay' => 50123,
        'payment_method' => 'qris',
        'status' => TopupStatus::Approved,
        'paid_at' => now(),
    ]);

    $response = $this->actingAs($merchant)
        ->getJson(route('merchant.billing.topup.status', $topup->id));

    $response->assertOk()
        ->assertJson([
            'invoice_number' => 'INV-CHECK-001',
            'status' => 'approved',
            'is_paid' => true,
            'amount' => 50000,
            'total_pay' => 50123,
            'current_balance' => 50000,
        ]);
});

test('companion quick pair creates or returns active demo device', function () {
    $response = $this->postJson(route('companion.quick_pair'));

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'pairing_code' => 'WRS-DEMO',
            ],
        ]);
});

test('merchant can cancel a pending topup ticket', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 0]);

    $topup = TopupRequest::create([
        'user_id' => $merchant->id,
        'invoice_number' => 'INV-CANCEL-001',
        'amount' => 50000,
        'unique_code' => 123,
        'total_pay' => 50123,
        'payment_method' => 'qris',
        'status' => TopupStatus::Pending,
    ]);

    $response = $this->actingAs($merchant)
        ->from(route('merchant.billing.index'))
        ->post(route('merchant.billing.topup.cancel', $topup->id));

    $response->assertRedirect(route('merchant.billing.index'));
    $response->assertSessionHas('success');

    $topup->refresh();
    expect($topup->status)->toBe(TopupStatus::Cancelled);
});

test('merchant cannot cancel an already approved topup ticket', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 0]);

    $topup = TopupRequest::create([
        'user_id' => $merchant->id,
        'invoice_number' => 'INV-APPROVED-001',
        'amount' => 50000,
        'unique_code' => 123,
        'total_pay' => 50123,
        'payment_method' => 'qris',
        'status' => TopupStatus::Approved,
    ]);

    $response = $this->actingAs($merchant)
        ->post(route('merchant.billing.topup.cancel', $topup->id));

    $response->assertSessionHas('error');
    $topup->refresh();
    expect($topup->status)->toBe(TopupStatus::Approved);
});

test('merchant cannot cancel another merchant topup ticket', function () {
    $merchantA = User::factory()->create(['role' => UserRole::Customer]);
    $merchantB = User::factory()->create(['role' => UserRole::Customer]);

    $topup = TopupRequest::create([
        'user_id' => $merchantA->id,
        'invoice_number' => 'INV-A-001',
        'amount' => 50000,
        'unique_code' => 123,
        'total_pay' => 50123,
        'payment_method' => 'qris',
        'status' => TopupStatus::Pending,
    ]);

    $response = $this->actingAs($merchantB)
        ->post(route('merchant.billing.topup.cancel', $topup->id));

    $response->assertForbidden();
    $topup->refresh();
    expect($topup->status)->toBe(TopupStatus::Pending);
});

test('billing page converts static qris to dynamic qris automatically for pending topup', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);
    Wallet::create(['user_id' => $merchant->id, 'balance' => 0]);

    $staticPayload = '00020101021126590016ID.CO.SHOPEE.WWW011893600918000077357202067735720303UMI51440014ID.CO.QRIS.WWW0215ID10210619075510303UMI5204539953033605802ID5909Toko Toti6008SURABAYA61056024562070703A016304BBDC';
    SystemSetting::set('qris_topup_payload', $staticPayload);

    TopupRequest::create([
        'user_id' => $merchant->id,
        'invoice_number' => 'INV-DYN-001',
        'amount' => 50000,
        'unique_code' => 543,
        'total_pay' => 50543,
        'payment_method' => 'qris',
        'status' => TopupStatus::Pending,
    ]);

    $response = $this->actingAs($merchant)
        ->get(route('merchant.billing.index'));

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Merchant/Billing')
            ->has('qris_topup.pending_dynamic_svg')
            ->where('qris_topup.merchant_name', 'Toko Toti')
            ->where('qris_topup.nmid', 'ID1021061907551')
        );
});

test('admin can access /admin/mobile-companion and manage multiple devices', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $merchant = User::factory()->create(['role' => UserRole::Customer]);

    $device = ListenerDevice::create([
        'user_id' => $merchant->id,
        'device_name' => 'HP Kasir Meja 1',
        'pairing_code' => 'WRS-TST1',
        'device_token' => 'token_tst1',
        'device_model' => 'Samsung Galaxy A54 5G',
        'android_version' => 'Android 14',
        'is_online' => true,
        'is_active' => true,
    ]);

    // Admin view
    $response = $this->actingAs($admin)
        ->get(route('admin.mobile_companion.index'));

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/MobileCompanion')
            ->has('devices.data', 1)
            ->where('devices.data.0.device_name', 'HP Kasir Meja 1')
            ->where('devices.data.0.device_model', 'Samsung Galaxy A54 5G')
            ->where('devices.data.0.pairing_code', 'WRS-TST1')
        );

    // Admin create new device for merchant
    $createResponse = $this->actingAs($admin)
        ->post(route('admin.mobile_companion.store'), [
            'user_id' => $merchant->id,
            'device_name' => 'HP Kasir Meja 2',
            'device_model' => 'Xiaomi Redmi Note 12',
        ]);

    $createResponse->assertRedirect();
    $this->assertDatabaseHas('listener_devices', [
        'user_id' => $merchant->id,
        'device_name' => 'HP Kasir Meja 2',
        'device_model' => 'Xiaomi Redmi Note 12',
    ]);

    // Admin regenerate code
    $regenResponse = $this->actingAs($admin)
        ->post(route('admin.mobile_companion.regenerate_code', $device->id));

    $regenResponse->assertRedirect();
    $device->refresh();
    expect($device->pairing_code)->not->toBe('WRS-TST1');
});

test('customer can add multiple mobile companion devices each with unique pairing code', function () {
    $merchant = User::factory()->create(['role' => UserRole::Customer]);

    // Add device 1
    $this->actingAs($merchant)
        ->post(route('merchant.listeners.generate_code'), [
            'device_name' => 'HP Meja Utama',
            'device_model' => 'Samsung Galaxy S24 Ultra',
        ])
        ->assertRedirect();

    // Add device 2
    $this->actingAs($merchant)
        ->post(route('merchant.listeners.generate_code'), [
            'device_name' => 'HP Kasir Meja 2',
            'device_model' => 'Xiaomi Poco X6',
        ])
        ->assertRedirect();

    $devices = ListenerDevice::where('user_id', $merchant->id)->get();
    expect($devices)->toHaveCount(2);
    expect($devices[0]->pairing_code)->not->toBe($devices[1]->pairing_code);

    // Verify customer listeners page displays both devices with models and pairing codes
    $this->actingAs($merchant)
        ->get(route('merchant.listeners.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Merchant/Listeners')
            ->has('devices', 2)
        );
});

test('admin can access analytics page with 7 days volume metrics', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);

    $response = $this->actingAs($admin)
        ->get(route('admin.analytics.index'));

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Analytics')
            ->has('metrics')
            ->has('top_merchants')
            ->has('bank_distribution')
            ->has('daily_volume', 7)
        );
});
