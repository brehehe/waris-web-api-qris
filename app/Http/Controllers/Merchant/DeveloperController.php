<?php

namespace App\Http\Controllers\Merchant;

use App\Http\Controllers\Controller;
use App\Models\ApiKey;
use App\Models\MerchantWebhook;
use App\Models\User;
use App\Models\WebhookDelivery;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DeveloperController extends Controller
{
    /**
     * Display API Credentials and Webhook configuration.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();

        $apiKeys = ApiKey::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get();

        $webhook = MerchantWebhook::where('user_id', $user->id)->first();

        $deliveries = $webhook
            ? WebhookDelivery::with('qrisGeneration:id,reference_id,amount')
                ->where('merchant_webhook_id', $webhook->id)
                ->orderByDesc('created_at')
                ->limit(10)
                ->get()
            : [];

        return Inertia::render('Merchant/Developer', [
            'api_keys' => $apiKeys,
            'webhook' => $webhook,
            'deliveries' => $deliveries,
            'new_secret' => session('new_secret'),
        ]);
    }

    /**
     * Generate a new API Key & Secret.
     */
    public function createKey(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $apiKey = 'wrs_live_'.Str::random(28);
        $rawSecret = 'wrs_sec_'.Str::random(36);

        ApiKey::create([
            'user_id' => $user->id,
            'name' => trim($validated['name']),
            'api_key' => $apiKey,
            'api_secret_hash' => hash('sha256', $rawSecret),
            'is_active' => true,
        ]);

        return back()
            ->with('success', 'API Key baru berhasil diterbitkan!')
            ->with('new_secret', [
                'api_key' => $apiKey,
                'api_secret' => $rawSecret,
            ]);
    }

    /**
     * Revoke (soft-delete) an API Key.
     */
    public function revokeKey(ApiKey $key): RedirectResponse
    {
        if ($key->user_id !== auth()->id()) {
            abort(403);
        }

        $key->delete();

        return back()->with('success', 'Kunci API berhasil dicabut (revoked).');
    }

    /**
     * Save or update webhook URL and generate secret if not set.
     */
    public function updateWebhook(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        $validated = $request->validate([
            'webhook_url' => ['required', 'url', 'max:255'],
        ]);

        $webhook = MerchantWebhook::where('user_id', $user->id)->first();

        if ($webhook) {
            $webhook->update([
                'webhook_url' => trim($validated['webhook_url']),
                'is_active' => true,
            ]);
        } else {
            MerchantWebhook::create([
                'user_id' => $user->id,
                'webhook_url' => trim($validated['webhook_url']),
                'secret_key' => 'whsec_'.Str::random(32),
                'is_active' => true,
            ]);
        }

        return back()->with('success', 'Konfigurasi Webhook berhasil disimpan!');
    }

    /**
     * Test sending a sample ping payload to the merchant webhook URL.
     */
    public function testWebhook(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();
        $webhook = MerchantWebhook::where('user_id', $user->id)->first();

        if (! $webhook) {
            return back()->withErrors(['webhook' => 'Harap konfigurasikan URL webhook terlebih dahulu.']);
        }

        $testPayload = [
            'event' => 'ping.test',
            'timestamp' => now()->toIso8601String(),
            'message' => 'Ini adalah tes ping dari gateway WARIS Web API QRIS.',
        ];

        $payloadJson = json_encode($testPayload);
        $signature = hash_hmac('sha256', $payloadJson, $webhook->secret_key);

        try {
            $res = Http::timeout(8)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'X-WARIS-SIGNATURE' => $signature,
                    'X-WARIS-EVENT' => 'ping.test',
                ])
                ->post($webhook->webhook_url, $testPayload);

            if ($res->successful()) {
                return back()->with('success', "Tes ping webhook berhasil! Server merespons HTTP {$res->status()}.");
            }

            return back()->withErrors(['webhook' => "Server webhook merespons error HTTP {$res->status()}: ".substr($res->body(), 0, 150)]);
        } catch (Throwable $e) {
            return back()->withErrors(['webhook' => 'Gagal menghubungi URL webhook: '.$e->getMessage()]);
        }
    }
}
