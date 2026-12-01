<?php

namespace App\Http\Controllers\Merchant;

use App\Enums\QrisStatus;
use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Services\QrisService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PaymentLinkController extends Controller
{
    public function __construct(
        protected QrisService $qrisService,
        protected WalletService $walletService
    ) {}

    /**
     * Display the merchant's payment links list & builder.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();
        $user->loadMissing('wallet');

        $activeQrisList = CustomerQris::where('user_id', $user->id)
            ->where('is_active', true)
            ->get(['id', 'qris_code', 'label', 'merchant_name']);

        $links = QrisGeneration::with('customerQris:id,qris_code,label')
            ->where('user_id', $user->id)
            ->where('reference_id', 'like', 'PAY-%')
            ->orderByDesc('created_at')
            ->paginate(15);

        return Inertia::render('Merchant/PaymentLinks', [
            'balance' => (float) ($user->wallet?->balance ?? 0.0),
            'fee' => $user->getActiveFee(),
            'active_qris_list' => $activeQrisList,
            'links' => $links,
            'app_base_url' => url('/'),
        ]);
    }

    /**
     * Create a new payment link.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1', 'max:50000000'],
            'title' => ['required', 'string', 'max:100'],
            'qris_code' => ['nullable', 'string', 'max:50'],
        ]);

        /** @var User $user */
        $user = auth()->user();
        $amount = (float) $validated['amount'];
        $fee = $user->getActiveFee();

        if (! $this->walletService->hasSufficientBalance($user, $fee)) {
            return back()->with('error', 'Saldo dompet tidak mencukupi untuk biaya generate (Biaya: Rp ' . number_format($fee, 0, ',', '.') . '). Silakan isi saldo terlebih dahulu.');
        }

        $referenceId = 'PAY-' . strtoupper(Str::random(8));

        // Select QRIS
        $qrisQuery = CustomerQris::where('user_id', $user->id)->where('is_active', true);
        if (! empty($validated['qris_code']) && $validated['qris_code'] !== 'random') {
            $qris = $qrisQuery->where('qris_code', $validated['qris_code'])->first();
        } else {
            $qris = $qrisQuery->inRandomOrder()->first();
        }

        if (! $qris) {
            return back()->with('error', 'Tidak ada QRIS aktif yang ditemukan.');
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

            return back()->with('success', "Link pembayaran {$referenceId} berhasil dibuat! Bagikan URL ke pelanggan Anda.");
        } catch (Throwable $e) {
            return back()->with('error', 'Gagal membuat link bayar: ' . $e->getMessage());
        }
    }

    /**
     * Public Checkout Screen for buyer accessing http://localhost:8001/pay/{reference}.
     */
    public function showPublicPay(string $reference): Response
    {
        $generation = QrisGeneration::with(['customerQris:id,label,merchant_name,merchant_city'])
            ->where('reference_id', $reference)
            ->firstOrFail();

        return Inertia::render('Public/Pay', [
            'reference_id' => $generation->reference_id,
            'amount' => (float) $generation->amount,
            'status' => $generation->status->value,
            'is_paid' => $generation->status === QrisStatus::Paid,
            'paid_at' => $generation->paid_at?->toIso8601String(),
            'merchant_name' => $generation->customerQris?->merchant_name ?? 'WARIS MERCHANT',
            'merchant_city' => $generation->customerQris?->merchant_city ?? 'INDONESIA',
            'qr_svg' => $generation->qr_image_path,
            'created_at' => $generation->created_at->toIso8601String(),
        ]);
    }

    /**
     * Polling endpoint for public checkout screen.
     */
    public function checkPublicStatus(string $reference): JsonResponse
    {
        $generation = QrisGeneration::where('reference_id', $reference)->first();

        if (! $generation) {
            return response()->json(['error' => 'Not found'], 404);
        }

        return response()->json([
            'reference_id' => $generation->reference_id,
            'status' => $generation->status->value,
            'is_paid' => $generation->status === QrisStatus::Paid,
            'amount' => (float) $generation->amount,
            'paid_at' => $generation->paid_at?->toIso8601String(),
        ]);
    }
}
