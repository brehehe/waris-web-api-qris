<?php

namespace App\Services;

use App\Enums\NotificationMatchStatus;
use App\Enums\QrisStatus;
use App\Enums\TopupStatus;
use App\Enums\UserRole;
use App\Events\PaymentReceivedEvent;
use App\Models\ListenerDevice;
use App\Models\ListenerNotification;
use App\Models\QrisGeneration;
use App\Models\TopupRequest;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ReconciliationService
{
    public function __construct(
        protected WebhookService $webhookService,
        protected WalletService $walletService
    ) {}

    /**
     * Process incoming notification from Android device and attempt auto-matching.
     *
     * @param array{
     *     package_name: string,
     *     bank_name: string,
     *     amount: float|int|string,
     *     sender_info?: ?string,
     *     raw_notification_text: string,
     *     notification_timestamp?: int|string
     * } $data
     * @return array{
     *     status: 'matched'|'unmatched',
     *     match_type?: ?string,
     *     notification: ListenerNotification,
     *     generation?: ?QrisGeneration,
     *     topup?: ?TopupRequest
     * }
     */
    public function processIncomingNotification(ListenerDevice $device, array $data): array
    {
        $amount = (float) $data['amount'];
        $bankName = $data['bank_name'] ?? 'BANK';
        $packageName = $data['package_name'] ?? 'com.android.bank';
        $rawText = $data['raw_notification_text'] ?? '';
        $senderInfo = $data['sender_info'] ?? null;
        $capturedAt = isset($data['notification_timestamp'])
            ? Carbon::createFromTimestampMs((int) $data['notification_timestamp'])
            : now();

        return DB::transaction(function () use ($device, $amount, $bankName, $packageName, $rawText, $senderInfo, $capturedAt, $data): array {
            // 0. Idempotency guard for Android Offline Retry Queue:
            // If exact same notification (device + raw_text + timestamp) was already processed, return it cleanly.
            if (isset($data['notification_timestamp'])) {
                $existingNotification = ListenerNotification::with('matchedGeneration')
                    ->where('listener_device_id', $device->id)
                    ->where('raw_text', $rawText)
                    ->whereBetween('captured_at', [
                        $capturedAt->copy()->subSeconds(2),
                        $capturedAt->copy()->addSeconds(2),
                    ])
                    ->first();

                if ($existingNotification) {
                    return [
                        'status' => $existingNotification->match_status === NotificationMatchStatus::Matched ? 'matched' : 'unmatched',
                        'match_type' => $existingNotification->matched_generation_id ? 'qris_generation' : null,
                        'notification' => $existingNotification,
                        'generation' => $existingNotification->matchedGeneration,
                        'topup' => null,
                    ];
                }
            }

            // 1. First priority: Check if this matches a pending TopupRequest (Deposit Saldo via QRIS)
            $topupQuery = TopupRequest::where('status', TopupStatus::Pending)
                ->where(function ($q) use ($amount) {
                    $q->where('total_pay', $amount)
                        ->orWhere('amount', $amount);
                })
                ->where('created_at', '>=', now()->subHours(24))
                ->lockForUpdate();

            // If listener belongs to a regular customer, scope to their topup; if admin, scope platform-wide
            if (! $device->user->isAdmin()) {
                $topupQuery->where('user_id', $device->user_id);
            }

            /** @var ?TopupRequest $matchedTopup */
            $matchedTopup = $topupQuery->orderBy('created_at', 'asc')->first();

            if ($matchedTopup) {
                // Find admin user to record as approver
                $approver = $device->user->isAdmin()
                    ? $device->user
                    : (User::where('role', UserRole::Admin)->first() ?? $device->user);

                // Atomically approve topup & credit wallet balance
                $this->walletService->approveTopup($matchedTopup, $approver);

                // Record matched notification
                $notification = ListenerNotification::create([
                    'listener_device_id' => $device->id,
                    'package_name' => $packageName,
                    'bank_name' => $bankName,
                    'amount' => $amount,
                    'sender_info' => $senderInfo,
                    'raw_text' => $rawText,
                    'matched_generation_id' => null,
                    'match_status' => NotificationMatchStatus::Matched,
                    'captured_at' => $capturedAt,
                    'created_at' => now(),
                ]);

                return [
                    'status' => 'matched',
                    'match_type' => 'topup',
                    'notification' => $notification,
                    'generation' => null,
                    'topup' => $matchedTopup,
                ];
            }

            // 2. Second priority: Check if this matches a customer QRIS payment generation
            $query = QrisGeneration::where('status', QrisStatus::Pending)
                ->where('amount', $amount)
                ->where('created_at', '>=', now()->subMinutes(60))
                ->lockForUpdate();

            // If listener belongs to a regular customer, scope to their invoices; if admin (or demo device), scope platform-wide
            if (! $device->user->isAdmin()) {
                $query->where('user_id', $device->user_id);
            }

            // If device only monitors assigned QRIS codes, scope query to those QRIS
            if (! empty($device->assigned_qris_codes)) {
                $query->whereHas('customerQris', function ($q) use ($device) {
                    $q->whereIn('qris_code', $device->assigned_qris_codes);
                });
            }

            /** @var ?QrisGeneration $matchedGeneration */
            $matchedGeneration = $query->orderBy('created_at', 'asc')->first();

            if ($matchedGeneration) {
                // Mark generation as PAID
                $matchedGeneration->update([
                    'status' => QrisStatus::Paid,
                    'paid_at' => now(),
                ]);

                // Create matched notification record
                $notification = ListenerNotification::create([
                    'listener_device_id' => $device->id,
                    'package_name' => $packageName,
                    'bank_name' => $bankName,
                    'amount' => $amount,
                    'sender_info' => $senderInfo,
                    'raw_text' => $rawText,
                    'matched_generation_id' => $matchedGeneration->id,
                    'match_status' => NotificationMatchStatus::Matched,
                    'captured_at' => $capturedAt,
                    'created_at' => now(),
                ]);

                // 1. Broadcast Real-time Event via Reverb WebSocket
                try {
                    broadcast(new PaymentReceivedEvent($matchedGeneration, $bankName));
                } catch (\Throwable) {
                    // Safe fallback if Reverb is offline
                }

                // 2. Dispatch outgoing webhook to merchant's server
                $this->webhookService->dispatchPaymentReceived($matchedGeneration, $bankName);

                return [
                    'status' => 'matched',
                    'match_type' => 'qris_generation',
                    'notification' => $notification,
                    'generation' => $matchedGeneration,
                    'topup' => null,
                ];
            }

            // Unmatched notification (could be unrelated personal transfer or expired)
            $notification = ListenerNotification::create([
                'listener_device_id' => $device->id,
                'package_name' => $packageName,
                'bank_name' => $bankName,
                'amount' => $amount,
                'sender_info' => $senderInfo,
                'raw_text' => $rawText,
                'matched_generation_id' => null,
                'match_status' => NotificationMatchStatus::Unmatched,
                'captured_at' => $capturedAt,
                'created_at' => now(),
            ]);

            return [
                'status' => 'unmatched',
                'match_type' => null,
                'notification' => $notification,
                'generation' => null,
                'topup' => null,
            ];
        });
    }
}
