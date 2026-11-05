<?php

namespace App\Http\Middleware;

use App\Models\ApiKey;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiKey
{
    /**
     * Handle an incoming request authenticated via API Key and Secret.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $apiKey = $request->header('X-API-KEY') ?: $request->bearerToken();
        $apiSecret = $request->header('X-API-SECRET');

        if (! $apiKey) {
            return response()->json([
                'success' => false,
                'error_code' => 'MISSING_API_CREDENTIALS',
                'message' => 'Header autentikasi X-API-KEY wajib disertakan.',
            ], 401);
        }

        $query = ApiKey::with('user.wallet')
            ->where('api_key', trim((string) $apiKey))
            ->where('is_active', true);

        // If secret is also provided in header, verify its hash
        if (! empty($apiSecret)) {
            $secretHash = hash('sha256', trim((string) $apiSecret));
            $query->where('api_secret_hash', $secretHash);
        }

        /** @var ?ApiKey $keyRecord */
        $keyRecord = $query->first();

        if (! $keyRecord || ! $keyRecord->user || ! $keyRecord->user->is_active) {
            return response()->json([
                'success' => false,
                'error_code' => 'INVALID_API_CREDENTIALS',
                'message' => 'API Key atau Secret tidak valid, tidak aktif, atau akun merchant disuspend.',
            ], 401);
        }

        // Update last used timestamp asynchronously/quietly
        $keyRecord->updateQuietly(['last_used_at' => now()]);

        // Bind user to request
        $request->setUserResolver(fn () => $keyRecord->user);
        $request->attributes->set('api_key_record', $keyRecord);

        return $next($request);
    }
}
