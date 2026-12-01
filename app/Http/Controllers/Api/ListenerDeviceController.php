<?php

namespace App\Http\Controllers\Api;

use App\Events\DeviceHeartbeatEvent;
use App\Http\Controllers\Controller;
use App\Models\ListenerDevice;
use App\Models\ListenerNotification;
use App\Services\NotificationParserService;
use App\Services\ReconciliationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ListenerDeviceController extends Controller
{
    public function __construct(
        protected ReconciliationService $reconciliationService,
        protected NotificationParserService $parserService
    ) {}

    /**
     * Pair a new Android device using the 6-character pairing code shown in Web Dashboard.
     */
    public function pair(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'pairing_code' => ['required', 'string'],
            'device_model' => ['nullable', 'string', 'max:100'],
            'android_version' => ['nullable', 'string', 'max:50'],
        ]);

        $code = strtoupper(trim($validated['pairing_code']));

        /** @var ?ListenerDevice $device */
        $device = ListenerDevice::where('pairing_code', $code)->first();

        if (! $device) {
            return response()->json([
                'success' => false,
                'error_code' => 'INVALID_PAIRING_CODE',
                'message' => 'Kode pairing tidak ditemukan atau sudah kedaluwarsa.',
            ], 404);
        }

        $device->update([
            'device_model' => $validated['device_model'] ?? $device->device_model,
            'android_version' => $validated['android_version'] ?? $device->android_version,
            'is_online' => true,
            'last_heartbeat_at' => now(),
        ]);

        broadcast(new DeviceHeartbeatEvent($device))->toOthers();

        return response()->json([
            'success' => true,
            'message' => 'Perangkat Android berhasil terhubung ke akun merchant!',
            'data' => [
                'device_id' => $device->id,
                'device_name' => $device->device_name,
                'device_token' => $device->device_token,
                'assigned_qris_codes' => $device->assigned_qris_codes ?? [],
            ],
        ]);
    }

    /**
     * Get current authenticated listener device status and merchant info.
     */
    public function status(Request $request): JsonResponse
    {
        /** @var ListenerDevice $device */
        $device = $request->attributes->get('listener_device');
        $device->loadMissing('user.wallet');

        return response()->json([
            'success' => true,
            'data' => [
                'device_id' => $device->id,
                'device_name' => $device->device_name,
                'pairing_code' => $device->pairing_code,
                'is_online' => $device->is_online,
                'assigned_qris_codes' => $device->assigned_qris_codes ?? [],
                'merchant_name' => $device->user?->name,
                'merchant_balance' => (float) ($device->user?->wallet?->balance ?? 0),
                'last_heartbeat_at' => $device->last_heartbeat_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Heartbeat ping sent by Android app every 30-60s ("Pasti Ada Jaringannya").
     */
    public function heartbeat(Request $request): JsonResponse
    {
        /** @var ListenerDevice $device */
        $device = $request->attributes->get('listener_device');

        $validated = $request->validate([
            'battery_level' => ['nullable', 'integer', 'between:0,100'],
            'is_charging' => ['nullable', 'boolean'],
            'network_type' => ['nullable', 'string', 'max:20'],
            'signal_dbm' => ['nullable', 'integer'],
            'ping_ms' => ['nullable', 'integer'],
        ]);

        $device->update([
            'is_online' => true,
            'battery_level' => $validated['battery_level'] ?? $device->battery_level,
            'is_charging' => $validated['is_charging'] ?? $device->is_charging,
            'network_type' => $validated['network_type'] ?? $device->network_type,
            'signal_dbm' => $validated['signal_dbm'] ?? $device->signal_dbm,
            'ping_ms' => $validated['ping_ms'] ?? $device->ping_ms,
            'last_heartbeat_at' => now(),
        ]);

        // Broadcast live telemetry update via Reverb WebSocket
        try {
            broadcast(new DeviceHeartbeatEvent($device));
        } catch (\Throwable) {
            // Safe fallback if Reverb is offline
        }

        return response()->json([
            'success' => true,
            'status' => 'ONLINE',
            'server_time' => now()->toIso8601String(),
        ]);
    }

    /**
     * Push notification captured by Android NotificationListenerService.
     */
    public function notify(Request $request): JsonResponse
    {
        /** @var ListenerDevice $device */
        $device = $request->attributes->get('listener_device');

        $validated = $request->validate([
            'package_name' => ['nullable', 'string', 'max:150'],
            'bank_name' => ['nullable', 'string', 'max:50'],
            'amount' => ['nullable', 'numeric'],
            'sender_info' => ['nullable', 'string', 'max:150'],
            'raw_notification_text' => ['required', 'string'],
            'notification_timestamp' => ['nullable', 'numeric'],
        ]);

        // Auto-detect and parse bank, amount, and sender if not explicitly supplied
        if (empty($validated['amount']) || empty($validated['bank_name'])) {
            $parsed = $this->parserService->parse(
                $validated['raw_notification_text'],
                $validated['package_name'] ?? null
            );
            $validated['amount'] = ! empty($validated['amount']) ? (float) $validated['amount'] : $parsed['amount'];
            $validated['bank_name'] = ! empty($validated['bank_name']) ? $validated['bank_name'] : $parsed['bank_name'];
            $validated['sender_info'] = ! empty($validated['sender_info']) ? $validated['sender_info'] : $parsed['sender_info'];
        }

        if (empty($validated['package_name'])) {
            $validated['package_name'] = 'id.waris.autolistener';
        }

        if (empty($validated['amount']) || $validated['amount'] <= 0) {
            return response()->json([
                'success' => false,
                'error_code' => 'UNPARSED_AMOUNT',
                'message' => 'Nominal transaksi tidak terdeteksi dari teks notifikasi. Pastikan format teks memuat nominal rupiah.',
            ], 422);
        }

        $result = $this->reconciliationService->processIncomingNotification($device, $validated);

        $matchedRef = $result['topup']?->invoice_number ?? $result['generation']?->reference_id;
        $matchType = $result['match_type'] ?? null;

        $msg = 'Notifikasi dicatat, namun tidak ditemukan transaksi pending yang sesuai.';
        if ($result['status'] === 'matched') {
            if ($matchType === 'topup') {
                $msg = "Deposit Topup {$matchedRef} sebesar Rp ".number_format((float) ($result['topup']->amount ?? $validated['amount']), 0, ',', '.').' berhasil diverifikasi dan saldo langsung masuk!';
            } else {
                $msg = "Pembayaran transaksi QRIS {$matchedRef} berhasil diverifikasi dan dicocokkan otomatis!";
            }
        }

        return response()->json([
            'success' => true,
            'match_status' => $result['status'],
            'match_type' => $matchType,
            'notification_id' => $result['notification']->id,
            'matched_reference_id' => $matchedRef,
            'bank_name' => $validated['bank_name'],
            'amount' => (float) $validated['amount'],
            'message' => $msg,
        ]);
    }

    /**
     * Retrieve recent incoming notifications and transactions for this listener device.
     */
    public function transactions(Request $request): JsonResponse
    {
        /** @var ListenerDevice $device */
        $device = $request->attributes->get('listener_device');

        $deviceIds = ListenerDevice::where('user_id', $device->user_id)->pluck('id');
        if (! $deviceIds->contains($device->id)) {
            $deviceIds->push($device->id);
        }

        $notifications = ListenerNotification::whereIn('listener_device_id', $deviceIds)
            ->with(['matchedGeneration'])
            ->latest('created_at')
            ->take(50)
            ->get();

        $todayQuery = ListenerNotification::whereIn('listener_device_id', $deviceIds)
            ->where('created_at', '>=', now()->startOfDay());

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
}
