<?php

namespace App\Http\Controllers\Merchant;

use App\Enums\QrisStatus;
use App\Events\PaymentReceivedEvent;
use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\ListenerNotification;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Services\QrisService;
use App\Services\WalletService;
use App\Services\WebhookService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(
        protected QrisService $qrisService,
        protected WalletService $walletService,
        protected WebhookService $webhookService
    ) {}

    /**
     * Display the "Buat Tagihan" page.
     */
    public function invoices(): Response
    {
        /** @var User $user */
        $user = auth()->user();
        $user->loadMissing('wallet');

        $activeQrisList = CustomerQris::where('user_id', $user->id)
            ->where('is_active', true)
            ->get(['id', 'qris_code', 'label', 'merchant_name']);

        $recentInvoices = QrisGeneration::with('customerQris:id,qris_code,label')
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(10)
            ->get();

        return Inertia::render('Merchant/Invoices/Create', [
            'balance' => (float) ($user->wallet?->balance ?? 0.0),
            'fee' => $user->getActiveFee(),
            'active_qris_list' => $activeQrisList,
            'recent_invoices' => $recentInvoices,
        ]);
    }

    /**
     * Create an on-the-spot Dynamic QRIS Invoice.
     */
    public function storeInvoice(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1', 'max:50000000'],
            'reference_id' => ['nullable', 'string', 'max:50'],
            'qris_code' => ['nullable', 'string', 'max:50'],
            'customer_name' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        /** @var User $user */
        $user = auth()->user();
        $amount = (float) $validated['amount'];
        $fee = $user->getActiveFee();

        if (! $this->walletService->hasSufficientBalance($user, $fee)) {
            return back()->with('error', 'Saldo dompet tidak mencukupi untuk biaya generate (Biaya: Rp '.number_format($fee, 0, ',', '.').'). Silakan isi saldo terlebih dahulu.');
        }

        $referenceId = ! empty($validated['reference_id'])
            ? trim($validated['reference_id'])
            : 'INV-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));

        // Select QRIS
        $qrisQuery = CustomerQris::where('user_id', $user->id)->where('is_active', true);
        if (! empty($validated['qris_code']) && $validated['qris_code'] !== 'random') {
            $qris = $qrisQuery->where('qris_code', $validated['qris_code'])->first();
        } else {
            $qris = $qrisQuery->inRandomOrder()->first();
        }

        if (! $qris) {
            return back()->with('error', 'Tidak ada QRIS aktif yang ditemukan. Silakan daftarkan QRIS toko Anda terlebih dahulu di menu QRIS SAYA.');
        }

        try {
            $dynamicPayload = $this->qrisService->convertToDynamic($qris->raw_static_payload, $amount, $referenceId);
            $qrSvg = $this->qrisService->generateQrBase64Svg($dynamicPayload);

            DB::transaction(function () use ($user, $qris, $referenceId, $amount, $fee, $dynamicPayload, $qrSvg, $request) {
                $generation = QrisGeneration::create([
                    'user_id' => $user->id,
                    'customer_qris_id' => $qris->id,
                    'reference_id' => $referenceId,
                    'amount' => $amount,
                    'fee_charged' => $fee,
                    'dynamic_payload' => $dynamicPayload,
                    'qr_image_path' => $qrSvg,
                    'status' => QrisStatus::Pending,
                    'ip_address' => $request->ip(),
                    'user_agent' => substr((string) $request->userAgent(), 0, 255),
                    'created_at' => now(),
                ]);

                $this->walletService->deductGenerateFee($user, $fee, $generation);
            });

            return back()->with('success', "Tagihan {$referenceId} sebesar Rp ".number_format($amount, 0, ',', '.').' berhasil dibuat dengan QRIS Dinamis!');
        } catch (Throwable $e) {
            return back()->with('error', 'Gagal membuat tagihan QRIS: '.$e->getMessage());
        }
    }

    /**
     * Display the "Transaksi" list page.
     */
    public function transactions(Request $request): Response
    {
        /** @var User $user */
        $user = auth()->user();

        $search = $request->input('search');
        $status = $request->input('status', 'all');

        $query = QrisGeneration::with('customerQris:id,qris_code,label')
            ->where('user_id', $user->id);

        if ($search) {
            $query->where('reference_id', 'like', "%{$search}%");
        }

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $transactions = $query->orderByDesc('created_at')->paginate(15)->withQueryString();

        $today = now()->startOfDay();
        $metrics = [
            'total_volume' => (float) QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->sum('amount'),
            'today_volume' => (float) QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->where('paid_at', '>=', $today)->sum('amount'),
            'paid_count' => QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->count(),
            'pending_count' => QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Pending)->count(),
            'total_count' => QrisGeneration::where('user_id', $user->id)->count(),
        ];

        return Inertia::render('Merchant/Transactions', [
            'transactions' => $transactions,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'metrics' => $metrics,
        ]);
    }

    /**
     * Manually update transaction status (e.g. mark as Paid or Expired).
     */
    public function updateStatus(Request $request, QrisGeneration $generation): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        // Ensure generation belongs to user unless admin
        if ($generation->user_id !== $user->id && ! $user->isAdmin()) {
            abort(403, 'Akses tidak diizinkan untuk transaksi ini.');
        }

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:paid,pending,expired'],
        ]);

        $newStatus = QrisStatus::from($validated['status']);

        if ($newStatus === QrisStatus::Paid) {
            $generation->update([
                'status' => QrisStatus::Paid,
                'paid_at' => now(),
            ]);

            // 1. Broadcast Real-time Event via Reverb WebSocket
            try {
                broadcast(new PaymentReceivedEvent($generation, 'MANUAL_CONFIRM'));
            } catch (Throwable) {
                // Ignore if Reverb offline
            }

            // 2. Dispatch outgoing webhook to merchant's server
            $this->webhookService->dispatchPaymentReceived($generation, 'MANUAL_CONFIRM');

            return back()->with('success', "Transaksi #{$generation->reference_id} berhasil ditandai Lunas secara manual!");
        } elseif ($newStatus === QrisStatus::Expired) {
            $generation->update([
                'status' => QrisStatus::Expired,
            ]);

            return back()->with('success', "Transaksi #{$generation->reference_id} berhasil diubah menjadi Kedaluwarsa!");
        } else {
            $generation->update([
                'status' => QrisStatus::Pending,
                'paid_at' => null,
            ]);

            return back()->with('success', "Transaksi #{$generation->reference_id} dikembalikan ke status Menunggu!");
        }
    }

    /**
     * Resend webhook notification for a transaction.
     */
    public function resendWebhook(QrisGeneration $generation): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        if ($generation->user_id !== $user->id) {
            abort(403);
        }

        $this->webhookService->dispatchPaymentReceived($generation, 'MERCHANT_MANUAL_RESEND');

        return back()->with('success', "Webhook untuk transaksi #{$generation->reference_id} berhasil dikirim ulang!");
    }

    /**
     * Display the "Analitik" page.
     */
    public function analytics(): Response
    {
        /** @var User $user */
        $user = auth()->user();

        $today = now()->startOfDay();
        $thisMonth = now()->startOfMonth();

        $totalPaid = QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->count();
        $totalGen = QrisGeneration::where('user_id', $user->id)->count();
        $conversionRate = $totalGen > 0 ? round(($totalPaid / $totalGen) * 100, 1) : 0;

        $stats = [
            'total_omset' => (float) QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->sum('amount'),
            'month_omset' => (float) QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->where('paid_at', '>=', $thisMonth)->sum('amount'),
            'today_omset' => (float) QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->where('paid_at', '>=', $today)->sum('amount'),
            'total_paid' => $totalPaid,
            'total_generated' => $totalGen,
            'conversion_rate' => $conversionRate,
            'total_fees_paid' => (float) QrisGeneration::where('user_id', $user->id)->sum('fee_charged'),
        ];

        // Bank distribution from matched listener notifications
        $deviceIds = $user->listenerDevices()->pluck('id');
        $bankStats = ListenerNotification::whereIn('listener_device_id', $deviceIds)
            ->select('bank_name', DB::raw('count(*) as count'), DB::raw('sum(amount) as total'))
            ->groupBy('bank_name')
            ->orderByDesc('count')
            ->limit(6)
            ->get();

        // 7 days trend
        $sevenDays = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->format('Y-m-d');
            $dayName = now()->subDays($i)->translatedFormat('D, d M');
            $dayPaid = (float) QrisGeneration::where('user_id', $user->id)
                ->where('status', QrisStatus::Paid)
                ->whereDate('paid_at', $date)
                ->sum('amount');
            $sevenDays[] = [
                'date' => $dayName,
                'amount' => $dayPaid,
            ];
        }

        return Inertia::render('Merchant/Analytics', [
            'stats' => $stats,
            'bank_stats' => $bankStats,
            'daily_trend' => $sevenDays,
        ]);
    }
}
