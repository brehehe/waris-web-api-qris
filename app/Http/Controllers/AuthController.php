<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\ApiKey;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    /**
     * Show the login page.
     */
    public function showLogin(): Response|RedirectResponse
    {
        if (Auth::check()) {
            return $this->redirectBasedOnRole(Auth::user());
        }

        return Inertia::render('Auth/Login');
    }

    /**
     * Handle incoming authentication attempt.
     */
    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $remember = (bool) $request->boolean('remember');

        if (! Auth::attempt($credentials, $remember)) {
            return back()->withErrors([
                'email' => 'Email atau password yang Anda masukkan tidak sesuai.',
            ])->onlyInput('email');
        }

        $request->session()->regenerate();

        /** @var User $user */
        $user = Auth::user();

        if (! $user->is_active) {
            Auth::logout();
            $request->session()->invalidate();

            return back()->withErrors([
                'email' => 'Akun Anda sedang dinonaktifkan / disuspend oleh administrator.',
            ]);
        }

        return $this->redirectBasedOnRole($user);
    }

    /**
     * Show registration page.
     */
    public function showRegister(): Response|RedirectResponse
    {
        if (Auth::check()) {
            return $this->redirectBasedOnRole(Auth::user());
        }

        return Inertia::render('Auth/Register');
    }

    /**
     * Handle new merchant registration.
     */
    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'string', 'email', 'max:150', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:25'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $rawSecret = 'wrs_sec_'.Str::random(32);

        $user = DB::transaction(function () use ($validated, $rawSecret): User {
            $user = User::create([
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'phone' => trim($validated['phone']),
                'password' => Hash::make($validated['password']),
                'role' => UserRole::Customer,
                'is_active' => true,
                'email_verified_at' => now(),
            ]);

            // Create prepaid wallet
            Wallet::create([
                'user_id' => $user->id,
                'balance' => 0.00,
            ]);

            // Create initial API credentials
            ApiKey::create([
                'user_id' => $user->id,
                'name' => 'Default Production Key',
                'api_key' => 'wrs_live_'.Str::random(24),
                'api_secret_hash' => hash('sha256', $rawSecret),
                'is_active' => true,
            ]);

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('merchant.dashboard')
            ->with('success', 'Selamat datang di WARIS! Akun merchant Anda telah aktif.');
    }

    /**
     * Handle user logout.
     */
    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home');
    }

    /**
     * Redirect authenticated user based on role.
     */
    protected function redirectBasedOnRole(User $user): RedirectResponse
    {
        if ($user->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('merchant.dashboard');
    }
}
