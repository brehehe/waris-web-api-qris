<?php

namespace App\Http\Controllers\Admin;

use App\Events\DeviceHeartbeatEvent;
use App\Http\Controllers\Controller;
use App\Models\ListenerDevice;
use App\Models\ListenerNotification;
use App\Models\User;
use App\Services\QrisService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class MobileCompanionController extends Controller
{
    public function __construct(
        protected QrisService $qrisService
    ) {}

    /**
     * Display all Android Mobile Companion devices across all merchants.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('search');
        $status = $request->query('status', 'all');
        $merchantId = $request->query('merchant_id');

        $query = ListenerDevice::with(['user:id,name,email,role'])
            ->withCount('notifications')
            ->orderByDesc('created_at');

        if ($search) {
            $query->where(function ($q) use ($search): void {
                $q->where('device_name', 'like', "%{$search}%")
                    ->orWhere('pairing_code', 'like', "%{$search}%")
                    ->orWhere('device_model', 'like', "%{$search}%")
                    ->orWhere('android_version', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search): void {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        if ($status === 'online') {
            $query->where('is_online', true);
        } elseif ($status === 'offline') {
            $query->where('is_online', false);
        }

        if ($merchantId) {
            $query->where('user_id', $merchantId);
        }

        $devices = $query->paginate(15)->withQueryString();

        // Attach pairing QR code SVG
        foreach ($devices->items() as $device) {
            if ($device->pairing_code) {
                try {
                    $pairPayload = json_encode([
                        'action' => 'pair',
                        'pairing_code' => $device->pairing_code,
                        'server_url' => url('/'),
                        'device_name' => $device->device_name,
                    ]);
                    $device->pairing_qr_svg = $this->qrisService->generateQrBase64Svg($pairPayload);
                } catch (Throwable) {
                    $device->pairing_qr_svg = null;
                }
            }
        }

        // Stats summary
        $totalDevices = ListenerDevice::count();
        $onlineDevices = ListenerDevice::where('is_online', true)->count();
        $offlineDevices = ListenerDevice::where('is_online', false)->count();
        $totalNotifications = ListenerNotification::count();

        // Active merchants for dropdown filter and creation
        $merchants = User::where('role', 'customer')
            ->where('is_active', true)
            ->orderBy('name')
            ->select(['id', 'name', 'email'])
            ->get();

        return Inertia::render('Admin/MobileCompanion', [
            'devices' => $devices,
            'stats' => [
                'total' => $totalDevices,
                'online' => $onlineDevices,
                'offline' => $offlineDevices,
                'total_notifications' => $totalNotifications,
            ],
            'merchants' => $merchants,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'merchant_id' => $merchantId,
            ],
        ]);
    }

    /**
     * Store a new Companion Device for a customer from admin.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'device_name' => ['required', 'string', 'max:100'],
            'device_model' => ['nullable', 'string', 'max:100'],
        ]);

        $pairingCode = 'WRS-'.strtoupper(Str::random(4));

        ListenerDevice::create([
            'user_id' => $validated['user_id'],
            'device_name' => trim($validated['device_name']),
            'pairing_code' => $pairingCode,
            'device_token' => 'wrs_dev_'.Str::random(32),
            'device_model' => $validated['device_model'] ?? null,
            'is_online' => false,
            'is_active' => true,
        ]);

        return back()->with('success', "Perangkat mobile pendamping berhasil didaftarkan dengan Kode Pairing: {$pairingCode}");
    }

    /**
     * Regenerate a new pairing code for an existing device.
     */
    public function regenerateCode(ListenerDevice $device): RedirectResponse
    {
        $newPairingCode = 'WRS-'.strtoupper(Str::random(4));

        $device->update([
            'pairing_code' => $newPairingCode,
            'device_token' => 'wrs_dev_'.Str::random(32),
            'last_heartbeat_at' => null,
        ]);

        return back()->with('success', "Kode pairing untuk perangkat '{$device->device_name}' berhasil diperbarui menjadi {$newPairingCode}");
    }

    /**
     * Toggle device active/inactive state.
     */
    public function toggleStatus(ListenerDevice $device): RedirectResponse
    {
        $newActive = ! $device->is_active;

        $device->update([
            'is_active' => $newActive,
            'is_online' => $newActive ? $device->is_online : false,
        ]);

        $statusLabel = $newActive ? 'diaktifkan' : 'dinonaktifkan';

        return back()->with('success', "Perangkat '{$device->device_name}' berhasil {$statusLabel}.");
    }

    /**
     * Delete a device.
     */
    public function destroy(ListenerDevice $device): RedirectResponse
    {
        $deviceName = $device->device_name;
        $device->delete();

        return back()->with('success', "Perangkat '{$deviceName}' berhasil dihapus dari sistem.");
    }

    /**
     * Simulate a ping heartbeat to verify real-time connection.
     */
    public function simulatePing(ListenerDevice $device): RedirectResponse
    {
        $device->update([
            'is_online' => true,
            'last_heartbeat_at' => now(),
            'battery_level' => 95,
            'is_charging' => true,
            'network_type' => 'WIFI',
            'signal_dbm' => -55,
            'ping_ms' => 28,
        ]);

        broadcast(new DeviceHeartbeatEvent($device))->toOthers();

        return back()->with('success', "Ping simulasi berhasil dikirim ke perangkat '{$device->device_name}'. Status kini ONLINE.");
    }
}
