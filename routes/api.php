<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\ListenerDeviceController;
use App\Http\Controllers\Api\QrisGenerateController;
use App\Http\Controllers\CompanionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| WARIS RESTful API Routes (v1)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {
    // Health Check & Webhook Test Receiver
    Route::get('health', function () {
        return response()->json([
            'status' => 'OK',
            'service' => 'WARIS Dynamic QRIS API Gateway',
            'version' => '1.0.0',
            'timestamp' => now()->toIso8601String(),
        ]);
    });
    Route::get('openapi.json', function () {
        return response()->file(public_path('downloads/waris-openapi.json'), [
            'Content-Type' => 'application/json',
        ]);
    });
    Route::post('webhook-test-receiver', [CompanionController::class, 'webhookTestReceiver']);

    // Public / Hybrid Status Inquiries (Works with or without X-API-KEY header)
    Route::get('qris/status/{reference_id?}', [AccountController::class, 'checkStatus']);
    Route::get('transactions/status/{reference_id?}', [AccountController::class, 'checkStatus']);

    // 1. Merchant Machine-to-Machine Endpoints (Protected by API Key & Secret)
    Route::middleware(['auth.apikey'])->group(function () {
        Route::post('qris/generate', QrisGenerateController::class);
        Route::get('account/balance', [AccountController::class, 'balance']);
        Route::get('qris/list', [AccountController::class, 'qrisList']);
        Route::get('transactions', [AccountController::class, 'transactions']);
        Route::post('transactions/{reference_id}/resend-webhook', [AccountController::class, 'resendWebhook']);
        Route::post('qris/resend-webhook', [AccountController::class, 'resendWebhook']);
    });

    // Fallback single transaction status check
    Route::get('transactions/{reference_id}', [AccountController::class, 'checkStatus']);

    // 2. Android Listener Companion Endpoints
    Route::prefix('listener')->group(function () {
        // Pairing with 6-char code from web dashboard (Public)
        Route::post('pair', [ListenerDeviceController::class, 'pair']);

        // Device Authenticated (Protected by X-DEVICE-TOKEN)
        Route::middleware(['auth.device'])->group(function () {
            Route::get('status', [ListenerDeviceController::class, 'status']);
            Route::post('heartbeat', [ListenerDeviceController::class, 'heartbeat']);
            Route::post('notify', [ListenerDeviceController::class, 'notify']);
            Route::get('transactions', [ListenerDeviceController::class, 'transactions']);
        });
    });
});
