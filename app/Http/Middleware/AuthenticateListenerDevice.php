<?php

namespace App\Http\Middleware;

use App\Models\ApiKey;
use App\Models\ListenerDevice;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateListenerDevice
{
    /**
     * Handle incoming request authenticated via Android Listener Device Token, Pairing Code, or API Key.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $deviceToken = $request->header('X-DEVICE-TOKEN') ?: $request->input('device_token');
        $pairingCode = $request->header('X-PAIRING-CODE') ?: $request->input('pairing_code');
        $apiKey = $request->header('X-API-KEY') ?: $request->input('api_key');

        /** @var ?ListenerDevice $device */
        $device = null;

        // 1. Authenticate via Device Token
        if (! empty($deviceToken)) {
            $device = ListenerDevice::with('user')
                ->where('device_token', $deviceToken)
                ->where('is_active', true)
                ->first();
        }

        // 2. Authenticate via 6-char Pairing Code
        if (! $device && ! empty($pairingCode)) {
            $device = ListenerDevice::with('user')
                ->where('pairing_code', strtoupper(trim((string) $pairingCode)))
                ->where('is_active', true)
                ->first();
        }

        // 3. Authenticate via Merchant API Key
        if (! $device && ! empty($apiKey)) {
            $keyRecord = ApiKey::with('user')
                ->where('api_key', trim((string) $apiKey))
                ->where('is_active', true)
                ->first();

            if ($keyRecord && $keyRecord->user && $keyRecord->user->is_active) {
                // Find or create a default webhook virtual device for this merchant
                $device = ListenerDevice::firstOrCreate(
                    [
                        'user_id' => $keyRecord->user_id,
                        'device_name' => 'Webhook API Listener',
                    ],
                    [
                        'pairing_code' => 'API-'.strtoupper(Str::random(4)),
                        'device_token' => 'dev_tok_api_'.Str::random(32),
                        'device_model' => 'Webhook / Automation Agent',
                        'android_version' => 'API Integration',
                        'is_online' => true,
                        'is_active' => true,
                    ]
                );
                $device->setRelation('user', $keyRecord->user);
            }
        }

        if (! $device || ! $device->user || ! $device->user->is_active) {
            return response()->json([
                'success' => false,
                'error_code' => 'UNAUTHORIZED_LISTENER',
                'message' => 'Autentikasi listener gagal. Harap sertakan header X-DEVICE-TOKEN, X-PAIRING-CODE, atau X-API-KEY yang valid.',
            ], 401);
        }

        $request->attributes->set('listener_device', $device);

        return $next($request);
    }
}
