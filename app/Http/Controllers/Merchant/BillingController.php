<?php

namespace App\Http\Controllers\Merchant;

use App\Enums\TopupStatus;
use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\QrisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class BillingController extends Controller
{
    public function __construct(
        protected QrisService $qrisService
    ) {}

    /**
     * Display the Billing, Topup and Wallet Ledger page.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();
        $user->loadMissing('wallet');

        $minTopup = (float) SystemSetting::get('min_topup_amount', 10000.00);
        $bankAccounts = json_decode((string) SystemSetting::get('bank_transfer_accounts', '[]'), true);

        $qrisImage = SystemSetting::get('qris_topup_image', null);
        $qrisPayload = SystemSetting::get('qris_topup_payload', null);

        // Auto-decode payload if image exists but string is not yet stored
        if (empty($qrisPayload) && ! empty($qrisImage)) {
            $imageFullPath = public_path(ltrim($qrisImage, '/'));
            $decodedFromImage = $this->qrisService->decodeFromImage($imageFullPath);
            if (! empty($decodedFromImage)) {
                $qrisPayload = $decodedFromImage;
                SystemSetting::set('qris_topup_payload', $decodedFromImage);
            }
        }

        $qrisMerchantName = SystemSetting::get('qris_topup_merchant_name');
        $qrisMerchantCity = SystemSetting::get('qris_topup_merchant_city');
        $qrisNmid = SystemSetting::get('qris_topup_nmid');

        // If payload is present, fallback unset metadata to parsed values from payload
        if (! empty($qrisPayload)) {
            try {
                $parsed = $this->qrisService->parse($qrisPayload);
                if (empty($qrisMerchantName) && ! empty($parsed['merchant_name'])) {
                    $qrisMerchantName = $parsed['merchant_name'];
                }
                if (empty($qrisMerchantCity) && ! empty($parsed['merchant_city'])) {
                    $qrisMerchantCity = $parsed['merchant_city'];
                }
                if (empty($qrisNmid) && ! empty($parsed['nmid'])) {
                    $qrisNmid = $parsed['nmid'];
                }
            } catch (Throwable) {
                // Ignore
            }
        }

        $qrisMerchantName = $qrisMerchantName ?: 'WARIS TEKNOLOGI INDONESIA';
        $qrisMerchantCity = $qrisMerchantCity ?: 'JAKARTA';
        $qrisNmid = $qrisNmid ?: 'ID1020000012345';
        $qrisInstructions = SystemSetting::get(
            'qris_topup_instructions',
            'Pindai QRIS resmi di atas menggunakan aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau E-Wallet (GoPay, OVO, DANA, ShopeePay).'
        );

        $topupRequests = TopupRequest::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        $mutations = WalletTransaction::where('wallet_id', $user->wallet?->id)
            ->orderByDesc('created_at')
            ->paginate(15);

        // Generate base QRIS SVG or dynamic pending QRIS SVG
        $qrisSvg = null;
        $dynamicPendingQrSvg = null;
        $dynamicPendingPayload = null;
        $pendingTopup = $topupRequests->firstWhere('status', TopupStatus::Pending);

        if (! empty($qrisPayload)) {
            try {
                $qrisSvg = $this->qrisService->generateQrBase64Svg($qrisPayload);

                if ($pendingTopup) {
                    $dynamicPayload = $this->qrisService->convertToDynamic(
                        $qrisPayload,
                        (float) $pendingTopup->total_pay,
                        $pendingTopup->invoice_number
                    );
                    $dynamicPendingQrSvg = $this->qrisService->generateQrBase64Svg($dynamicPayload);
                    $dynamicPendingPayload = $dynamicPayload;
                }
            } catch (Throwable) {
                // Ignore parsing errors gracefully
            }
        }

        return Inertia::render('Merchant/Billing', [
            'balance' => (float) ($user->wallet?->balance ?? 0.0),
            'min_topup' => $minTopup,
            'bank_accounts' => $bankAccounts,
            'qris_topup' => [
                'image' => $qrisImage,
                'payload' => $qrisPayload,
                'merchant_name' => $qrisMerchantName,
                'merchant_city' => $qrisMerchantCity,
                'nmid' => $qrisNmid,
                'instructions' => $qrisInstructions,
                'base_svg' => $qrisSvg,
                'pending_dynamic_svg' => $dynamicPendingQrSvg,
                'pending_dynamic_payload' => $dynamicPendingPayload,
            ],
            'topup_requests' => $topupRequests,
            'mutations' => $mutations,
        ]);
    }

    /**
     * Create a new topup invoice request.
     */
    public function store(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();
        $minTopup = (float) SystemSetting::get('min_topup_amount', 10000.00);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', "min:{$minTopup}"],
            'payment_method' => ['nullable', 'string', 'max:50'],
        ]);

        $amount = (float) $validated['amount'];
        $uniqueCode = rand(101, 999);
        $totalPay = $amount + $uniqueCode;
        $invoiceNumber = 'INV-TOPUP-'.date('Ymd').'-'.strtoupper(Str::random(5));

        TopupRequest::create([
            'invoice_number' => $invoiceNumber,
            'user_id' => $user->id,
            'amount' => $amount,
            'unique_code' => $uniqueCode,
            'total_pay' => $totalPay,
            'payment_method' => $validated['payment_method'] ?? 'qris',
            'status' => TopupStatus::Pending,
        ]);

        return back()->with('success', "Tiket Topup {$invoiceNumber} berhasil dibuat. Silakan pindai QRIS dan bayar tepat Rp ".number_format($totalPay, 0, ',', '.').'.');
    }

    /**
     * Upload proof of payment file.
     */
    public function uploadProof(Request $request, TopupRequest $topup): RedirectResponse
    {
        if ($topup->user_id !== auth()->id()) {
            abort(403);
        }

        $validated = $request->validate([
            'proof_file' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $file = $validated['proof_file'];
        $filename = 'proof_'.$topup->id.'_'.time().'.'.$file->getClientOriginalExtension();
        $path = $file->storeAs('proofs', $filename, 'public');

        $topup->update([
            'proof_file' => '/storage/'.$path,
        ]);

        return back()->with('success', 'Bukti pembayaran berhasil diunggah. Menunggu konfirmasi admin.');
    }

    /**
     * Check live status of a topup invoice.
     */
    public function checkStatus(TopupRequest $topup): JsonResponse
    {
        if ($topup->user_id !== auth()->id()) {
            abort(403);
        }

        /** @var User $user */
        $user = auth()->user();
        $user->loadMissing('wallet');

        return response()->json([
            'invoice_number' => $topup->invoice_number,
            'status' => $topup->status->value,
            'is_paid' => $topup->status === TopupStatus::Approved,
            'amount' => (float) $topup->amount,
            'total_pay' => (float) $topup->total_pay,
            'current_balance' => (float) ($user->wallet?->balance ?? 0.0),
            'paid_at' => $topup->paid_at?->toIso8601String(),
        ]);
    }

    /**
     * Cancel an active or pending topup ticket.
     */
    public function cancel(TopupRequest $topup): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        abort_if($topup->user_id !== $user->id && ! $user->isAdmin(), 403);

        if ($topup->status !== TopupStatus::Pending) {
            return back()->with('error', 'Hanya tagihan topup yang berstatus pending yang dapat dibatalkan.');
        }

        $topup->update([
            'status' => TopupStatus::Cancelled,
            'admin_notes' => 'Dibatalkan oleh pengguna pada '.now()->translatedFormat('d M Y H:i:s'),
        ]);

        return back()->with('success', "Tiket tagihan #{$topup->invoice_number} berhasil dibatalkan.");
    }
}
