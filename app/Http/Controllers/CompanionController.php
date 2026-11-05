<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\ListenerDevice;
use App\Models\ListenerNotification;
use App\Models\TopupRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CompanionController extends Controller
{
    /**
     * Display the Android Companion Web App for Cashier Listeners.
     */
    public function index(Request $request): Response
    {
        $user = auth()->user();

        // Find or provide demo pairing code
        $samplePairingCode = null;
        if ($user) {
            $samplePairingCode = ListenerDevice::where('user_id', $user->id)
                ->where('is_active', true)
                ->latest()
                ->value('pairing_code');
        }

        if (! $samplePairingCode) {
            $samplePairingCode = ListenerDevice::where('is_active', true)->latest()->value('pairing_code');
        }

        // Pending topups for quick simulation
        $pendingTopups = TopupRequest::where('status', 'pending')
            ->latest()
            ->take(6)
            ->get(['invoice_number', 'total_pay', 'amount', 'created_at']);

        // Recent incoming notifications and transactions
        $recentTransactions = ListenerNotification::with('matchedGeneration')
            ->latest('created_at')
            ->take(30)
            ->get()
            ->map(function (ListenerNotification $notif) {
                return [
                    'id' => $notif->id,
                    'bank' => $notif->bank_name,
                    'amount' => (float) $notif->amount,
                    'sender' => $notif->sender_info ?: 'Pengirim Mutasi',
                    'raw_text' => $notif->raw_text,
                    'match_status' => $notif->match_status?->value ?? (string) $notif->match_status,
                    'reference_id' => $notif->matchedGeneration?->reference_id,
                    'created_at' => $notif->created_at?->toIso8601String() ?? now()->toIso8601String(),
                    'time_formatted' => $notif->created_at ? $notif->created_at->format('H:i') : now()->format('H:i'),
                    'date_formatted' => $notif->created_at ? $notif->created_at->translatedFormat('d M Y') : now()->translatedFormat('d M Y'),
                ];
            });

        $todayAmount = (float) ListenerNotification::where('created_at', '>=', now()->startOfDay())->sum('amount');
        $todayCount = ListenerNotification::where('created_at', '>=', now()->startOfDay())->count();
        $todayMatched = ListenerNotification::where('created_at', '>=', now()->startOfDay())
            ->where('match_status', 'matched')
            ->count();

        return Inertia::render('Companion/App', [
            'api_base_url' => url('/api/v1'),
            'app_version' => '1.2.0-android',
            'sample_pairing_code' => $samplePairingCode,
            'pending_topups' => $pendingTopups,
            'initial_transactions' => $recentTransactions,
            'initial_stats' => [
                'today_amount' => $todayAmount,
                'today_count' => $todayCount,
                'today_matched' => $todayMatched,
            ],
        ]);
    }

    /**
     * Quick Demo Pair helper for immediate trial testing.
     */
    public function quickPair(Request $request): JsonResponse
    {
        /** @var ?User $user */
        $user = auth()->user() ?? User::where('role', 'admin')->first() ?? User::first();

        if (! $user) {
            $user = User::create([
                'name' => 'Demo Merchant',
                'email' => 'demo_listener@waris.id',
                'phone' => '081299998888',
                'password' => bcrypt('password'),
                'role' => UserRole::Customer,
                'is_active' => true,
            ]);
        }

        $code = 'WRS-DEMO';
        $device = ListenerDevice::firstOrCreate(
            ['pairing_code' => $code],
            [
                'user_id' => $user->id,
                'device_name' => 'Companion Android Kasir (Auto-Listener)',
                'device_token' => 'wrs_dev_token_demo_'.Str::random(24),
                'device_model' => 'POS Terminal Android 14',
                'android_version' => 'Android 14',
                'is_online' => true,
                'is_active' => true,
            ]
        );

        $device->update([
            'is_online' => true,
            'last_heartbeat_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Perangkat demo berhasil dipasangkan!',
            'data' => [
                'device_id' => $device->id,
                'device_name' => $device->device_name,
                'device_token' => $device->device_token,
                'pairing_code' => $device->pairing_code,
                'assigned_qris_codes' => $device->assigned_qris_codes ?? [],
            ],
        ]);
    }

    /**
     * Web & Mobile API endpoint to fetch incoming transactions for the companion app.
     */
    public function transactions(Request $request): JsonResponse
    {
        $token = $request->header('X-DEVICE-TOKEN') ?: $request->query('device_token');
        $device = null;
        if ($token) {
            $device = ListenerDevice::where('device_token', $token)->first();
        }

        $query = ListenerNotification::with('matchedGeneration');

        if ($device) {
            $deviceIds = ListenerDevice::where('user_id', $device->user_id)->pluck('id');
            if (! $deviceIds->contains($device->id)) {
                $deviceIds->push($device->id);
            }
            $query->whereIn('listener_device_id', $deviceIds);
        }

        $notifications = $query->latest('created_at')->take(50)->get();

        $todayQuery = (clone $query)->where('created_at', '>=', now()->startOfDay());
        $todayAmount = (float) $todayQuery->sum('amount');
        $todayCount = $todayQuery->count();
        $todayMatched = (clone $todayQuery)->where('match_status', 'matched')->count();

        $items = $notifications->map(function (ListenerNotification $notif) {
            return [
                'id' => $notif->id,
                'bank' => $notif->bank_name,
                'amount' => (float) $notif->amount,
                'sender' => $notif->sender_info ?: 'Pengirim Mutasi',
                'raw_text' => $notif->raw_text,
                'match_status' => $notif->match_status?->value ?? (string) $notif->match_status,
                'reference_id' => $notif->matchedGeneration?->reference_id,
                'created_at' => $notif->created_at?->toIso8601String() ?? now()->toIso8601String(),
                'time_formatted' => $notif->created_at ? $notif->created_at->format('H:i') : now()->format('H:i'),
                'date_formatted' => $notif->created_at ? $notif->created_at->translatedFormat('d M Y') : now()->translatedFormat('d M Y'),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $items,
            'stats' => [
                'today_amount' => $todayAmount,
                'today_count' => $todayCount,
                'today_matched' => $todayMatched,
            ],
        ]);
    }

    /**
     * Local test receiver endpoint for merchants testing webhooks.
     */
    public function webhookTestReceiver(Request $request): JsonResponse
    {
        $payload = $request->all();
        $signature = $request->header('X-WARIS-Signature');

        return response()->json([
            'status' => 'received',
            'message' => 'WARIS Local Webhook Test Receiver successfully captured the payload!',
            'signature_header' => $signature,
            'received_data' => $payload,
            'received_at' => now()->toIso8601String(),
        ], 200);
    }

    /**
     * Download & Installation Guide page for HP Pendamping Android.
     */
    public function downloadPage(): Response
    {
        $user = auth()->user();
        $samplePairingCode = null;
        if ($user) {
            $samplePairingCode = ListenerDevice::where('user_id', $user->id)
                ->where('is_active', true)
                ->latest()
                ->value('pairing_code');
        }

        return Inertia::render('Companion/Download', [
            'app_version' => '1.2.0-android',
            'apk_download_url' => url('/download/companion.apk'),
            'web_app_url' => url('/companion'),
            'sample_pairing_code' => $samplePairingCode ?? 'WRS-DEMO',
        ]);
    }

    /**
     * Serve APK download for Android companion.
     */
    public function downloadApk()
    {
        $apkPath = public_path('downloads/waris-companion-v1.2.0.apk');
        $builtApkPath = base_path('android/app/build/outputs/apk/debug/app-debug.apk');

        if (! file_exists($apkPath) && file_exists($builtApkPath)) {
            if (! is_dir(dirname($apkPath))) {
                mkdir(dirname($apkPath), 0755, true);
            }
            copy($builtApkPath, $apkPath);
        }

        if (! file_exists($apkPath)) {
            abort(404, 'File APK sedang disiapkan. Silakan gunakan versi Web Companion di /companion.');
        }

        return response()->download($apkPath, 'WARIS-Companion-v1.2.0.apk', [
            'Content-Type' => 'application/vnd.android.package-archive',
            'Content-Length' => (string) filesize($apkPath),
            'Cache-Control' => 'no-cache, must-revalidate',
        ]);
    }
}
