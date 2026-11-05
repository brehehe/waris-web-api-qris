<?php

namespace App\Http\Controllers\Merchant;

use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\ListenerDevice;
use App\Models\User;
use App\Services\QrisService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ListenerController extends Controller
{
    public function __construct(
        protected QrisService $qrisService
    ) {}

    /**
     * Display the Android Listeners and real-time network telemetry page.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();

        $devices = ListenerDevice::where('user_id', $user->id)
            ->withCount('notifications')
            ->orderByDesc('created_at')
            ->get();

        // Attach pairing QR code SVG to each device
        foreach ($devices as $device) {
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

        $activeQrisList = CustomerQris::where('user_id', $user->id)
            ->where('is_active', true)
            ->select(['id', 'qris_code', 'label'])
            ->get();

        return Inertia::render('Merchant/Listeners', [
            'devices' => $devices,
            'active_qris_list' => $activeQrisList,
        ]);
    }

    /**
     * Generate a new pairing code for a new Android Companion Device.
     */
    public function generateCode(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        $validated = $request->validate([
            'device_name' => ['required', 'string', 'max:100'],
            'device_model' => ['nullable', 'string', 'max:100'],
            'assigned_qris_codes' => ['nullable', 'array'],
        ]);

        $pairingCode = 'WRS-'.strtoupper(Str::random(4));

        ListenerDevice::create([
            'user_id' => $user->id,
            'device_name' => trim($validated['device_name']),
            'pairing_code' => $pairingCode,
            'device_token' => 'wrs_dev_'.Str::random(32),
            'device_model' => $validated['device_model'] ?? null,
            'assigned_qris_codes' => $validated['assigned_qris_codes'] ?? [],
            'is_online' => false,
            'is_active' => true,
        ]);

        return back()->with('success', "Perangkat baru berhasil didaftarkan dengan Kode Pairing: {$pairingCode}");
    }

    /**
     * Regenerate a new pairing code for customer's device.
     */
    public function regenerateCode(ListenerDevice $device): RedirectResponse
    {
        if ($device->user_id !== auth()->id()) {
            abort(403);
        }

        $newPairingCode = 'WRS-'.strtoupper(Str::random(4));

        $device->update([
            'pairing_code' => $newPairingCode,
            'device_token' => 'wrs_dev_'.Str::random(32),
            'last_heartbeat_at' => null,
        ]);

        return back()->with('success', "Kode pairing untuk perangkat '{$device->device_name}' berhasil diperbarui menjadi {$newPairingCode}");
    }

    /**
     * Update device settings (name & assigned QRIS codes).
     */
    public function update(Request $request, ListenerDevice $device): RedirectResponse
    {
        if ($device->user_id !== auth()->id()) {
            abort(403);
        }

        $validated = $request->validate([
            'device_name' => ['required', 'string', 'max:100'],
            'assigned_qris_codes' => ['nullable', 'array'],
        ]);

        $device->update([
            'device_name' => trim($validated['device_name']),
            'assigned_qris_codes' => $validated['assigned_qris_codes'] ?? [],
        ]);

        return back()->with('success', 'Pengaturan perangkat berhasil diperbarui.');
    }

    /**
     * Delete (soft-delete) a device.
     */
    public function destroy(ListenerDevice $device): RedirectResponse
    {
        if ($device->user_id !== auth()->id()) {
            abort(403);
        }

        $device->delete();

        return back()->with('success', 'Perangkat berhasil dihapus.');
    }
}
