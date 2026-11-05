<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        if ($user) {
            $user->loadMissing('wallet');
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role->value,
                    'balance' => $user->wallet ? (float) $user->wallet->balance : 0.0,
                    'custom_fee' => $user->custom_fee_per_generate ? (float) $user->custom_fee_per_generate : null,
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'message' => fn () => $request->session()->get('message'),
            ],
            'reverb' => [
                'key' => config('reverb.apps.apps.0.key', env('VITE_REVERB_APP_KEY')),
                'host' => config('reverb.apps.apps.0.options.host', env('VITE_REVERB_HOST', 'localhost')),
                'port' => config('reverb.apps.apps.0.options.port', env('VITE_REVERB_PORT', 8080)),
                'scheme' => config('reverb.apps.apps.0.options.scheme', env('VITE_REVERB_SCHEME', 'http')),
            ],
        ];
    }
}
