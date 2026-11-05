<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CompanionController;
use App\Http\Controllers\ComproController;
use App\Http\Controllers\DocumentationController;
use App\Http\Controllers\Merchant;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public & Web Company Profile Routes
|--------------------------------------------------------------------------
*/

Route::get('/', [ComproController::class, 'index'])->name('home');
Route::post('/demo/simulator', [ComproController::class, 'simulator'])->name('demo.simulator');
Route::get('/docs', [DocumentationController::class, 'index'])->name('docs');
Route::get('/companion', [CompanionController::class, 'index'])->name('companion');
Route::get('/companion/transactions', [CompanionController::class, 'transactions'])->name('companion.transactions');
Route::post('/companion/quick-pair', [CompanionController::class, 'quickPair'])->name('companion.quick_pair');
Route::get('/download/companion', [CompanionController::class, 'downloadPage'])->name('companion.download');
Route::get('/download/companion.apk', [CompanionController::class, 'downloadApk'])->name('companion.apk');

// Public checkout link for buyers
Route::get('/pay/{reference}', [Merchant\PaymentLinkController::class, 'showPublicPay'])->name('pay.public');
Route::get('/pay/{reference}/status', [Merchant\PaymentLinkController::class, 'checkPublicStatus'])->name('pay.status');

// Universal Portal Router (intelligently routes guests to login, merchants to dashboard, admins to admin console)
Route::get('/portal', function () {
    if (! auth()->check()) {
        return redirect()->route('login');
    }

    if (auth()->user()->isAdmin()) {
        return redirect()->route('admin.dashboard');
    }

    return redirect()->route('merchant.dashboard');
})->name('portal');

/*
|--------------------------------------------------------------------------
| Authentication Routes
|--------------------------------------------------------------------------
*/

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.post');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->name('register.post');
});

Route::post('/logout', [AuthController::class, 'logout'])->name('logout')->middleware('auth');

/*
|--------------------------------------------------------------------------
| Merchant Customer Portal Routes (role:customer)
|--------------------------------------------------------------------------
*/

Route::middleware(['auth', 'role:customer'])->prefix('dashboard')->name('merchant.')->group(function () {
    Route::get('/', [Merchant\DashboardController::class, 'index'])->name('dashboard');

    // Brand Title "Pembayaran"
    Route::get('/invoices', [Merchant\PaymentController::class, 'invoices'])->name('invoices.index');
    Route::post('/invoices', [Merchant\PaymentController::class, 'storeInvoice'])->name('invoices.store');
    Route::get('/payment-links', [Merchant\PaymentLinkController::class, 'index'])->name('payment_links.index');
    Route::post('/payment-links', [Merchant\PaymentLinkController::class, 'store'])->name('payment_links.store');
    Route::get('/transactions', [Merchant\PaymentController::class, 'transactions'])->name('transactions.index');
    Route::patch('/transactions/{generation}/status', [Merchant\PaymentController::class, 'updateStatus'])->name('transactions.update_status');
    Route::post('/transactions/{generation}/resend-webhook', [Merchant\PaymentController::class, 'resendWebhook'])->name('transactions.resend_webhook');
    Route::get('/analytics', [Merchant\PaymentController::class, 'analytics'])->name('analytics.index');

    // Brand Title "QRIS & HP"
    Route::get('/qris', [Merchant\QrisController::class, 'index'])->name('qris.index');
    Route::post('/qris', [Merchant\QrisController::class, 'store'])->name('qris.store');
    Route::post('/qris/decode-image', [Merchant\QrisController::class, 'decodeImage'])->name('qris.decode_image');
    Route::post('/billing/decode-qris', [Merchant\QrisController::class, 'decodeImage'])->name('billing.decode_qris');
    Route::patch('/qris/{qris}/toggle', [Merchant\QrisController::class, 'toggle'])->name('qris.toggle');
    Route::delete('/qris/{qris}', [Merchant\QrisController::class, 'destroy'])->name('qris.destroy');

    Route::get('/listeners', [Merchant\ListenerController::class, 'index'])->name('listeners.index');
    Route::post('/listeners/generate-code', [Merchant\ListenerController::class, 'generateCode'])->name('listeners.generate_code');
    Route::post('/listeners/{device}/regenerate-code', [Merchant\ListenerController::class, 'regenerateCode'])->name('listeners.regenerate_code');
    Route::put('/listeners/{device}', [Merchant\ListenerController::class, 'update'])->name('listeners.update');
    Route::delete('/listeners/{device}', [Merchant\ListenerController::class, 'destroy'])->name('listeners.destroy');

    Route::get('/mutations', [Merchant\MutationController::class, 'index'])->name('mutations.index');

    // Brand Title "Saldo & Biaya"
    Route::get('/billing', [Merchant\BillingController::class, 'index'])->name('billing.index');
    Route::post('/billing/topup', [Merchant\BillingController::class, 'store'])->name('billing.topup.store');
    Route::get('/billing/topup/{topup}/status', [Merchant\BillingController::class, 'checkStatus'])->name('billing.topup.status');
    Route::post('/billing/topup/{topup}/proof', [Merchant\BillingController::class, 'uploadProof'])->name('billing.topup.proof');
    Route::post('/billing/topup/{topup}/cancel', [Merchant\BillingController::class, 'cancel'])->name('billing.topup.cancel');

    Route::get('/pricing', [Merchant\PricingController::class, 'index'])->name('pricing.index');

    // Brand Title "Developer"
    Route::get('/developer', [Merchant\DeveloperController::class, 'index'])->name('developer.index');
    Route::post('/developer/keys', [Merchant\DeveloperController::class, 'createKey'])->name('developer.keys.store');
    Route::delete('/developer/keys/{key}', [Merchant\DeveloperController::class, 'revokeKey'])->name('developer.keys.destroy');
    Route::post('/developer/webhook', [Merchant\DeveloperController::class, 'updateWebhook'])->name('developer.webhook.store');
    Route::post('/developer/webhook/test', [Merchant\DeveloperController::class, 'testWebhook'])->name('developer.webhook.test');
});

/*
|--------------------------------------------------------------------------
| Admin Portal Routes (role:admin)
|--------------------------------------------------------------------------
*/

Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', [Admin\DashboardController::class, 'index'])->name('dashboard');

    // Brand Title "Pembayaran" (Admin View)
    Route::get('/invoices', [Admin\InvoiceController::class, 'index'])->name('invoices.index');
    Route::post('/invoices', [Admin\InvoiceController::class, 'store'])->name('invoices.store');
    Route::get('/payment-links', [Admin\PaymentLinkController::class, 'index'])->name('payment_links.index');
    Route::get('/transactions', [Admin\TransactionController::class, 'index'])->name('transactions.index');
    Route::get('/analytics', [Admin\AnalyticsController::class, 'index'])->name('analytics.index');

    // Brand Title "QRIS & HP" (Admin View)
    Route::get('/mobile-companion', [Admin\MobileCompanionController::class, 'index'])->name('mobile_companion.index');
    Route::post('/mobile-companion/devices', [Admin\MobileCompanionController::class, 'store'])->name('mobile_companion.store');
    Route::post('/mobile-companion/devices/{device}/regenerate-code', [Admin\MobileCompanionController::class, 'regenerateCode'])->name('mobile_companion.regenerate_code');
    Route::patch('/mobile-companion/devices/{device}/toggle-status', [Admin\MobileCompanionController::class, 'toggleStatus'])->name('mobile_companion.toggle_status');
    Route::delete('/mobile-companion/devices/{device}', [Admin\MobileCompanionController::class, 'destroy'])->name('mobile_companion.destroy');
    Route::post('/mobile-companion/devices/{device}/simulate-ping', [Admin\MobileCompanionController::class, 'simulatePing'])->name('mobile_companion.simulate_ping');
    Route::get('/mutations', [Admin\MutationController::class, 'index'])->name('mutations.index');

    // Brand Title "Saldo & Biaya" (Admin View)
    Route::get('/topups', [Admin\TopupApprovalController::class, 'index'])->name('topups.index');
    Route::post('/topups/{topup}/approve', [Admin\TopupApprovalController::class, 'approve'])->name('topups.approve');
    Route::post('/topups/{topup}/reject', [Admin\TopupApprovalController::class, 'reject'])->name('topups.reject');
    Route::get('/pricing', [Admin\PricingController::class, 'index'])->name('pricing.index');

    // Brand Title "Developer" / Platform Control (Admin View)
    Route::get('/merchants', [Admin\MerchantController::class, 'index'])->name('merchants.index');
    Route::patch('/merchants/{user}/fee', [Admin\MerchantController::class, 'updateFee'])->name('merchants.fee');
    Route::patch('/merchants/{user}/toggle-status', [Admin\MerchantController::class, 'toggleStatus'])->name('merchants.toggle_status');

    // Global Platform Settings & Official QRIS Topup
    Route::get('/settings', [Admin\SettingController::class, 'index'])->name('settings.index');
    Route::post('/settings', [Admin\SettingController::class, 'update'])->name('settings.update');
});
