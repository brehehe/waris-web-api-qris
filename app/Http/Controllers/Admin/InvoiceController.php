<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QrisStatus;
use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Services\QrisService;
use App\Services\WalletService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class InvoiceController extends Controller
{
    public function __construct(
        protected QrisService $qrisService,
        protected WalletService $walletService
    ) {}

    /**
     * Display all invoices generated across the platform.
     */
    public function index(Request $request): Response
    {
        $search = $request->input('search');
        $status = $request->input('status', 'all');
        $merchantId = $request->input('merchant_id');

        $query = QrisGeneration::with(['user:id,name,email,phone', 'customerQris:id,qris_code,label'])
            ->where('reference_id', 'like', 'INV-%');

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($merchantId) {
            $query->where('user_id', $merchantId);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('reference_id', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $invoices = $query->orderByDesc('created_at')->paginate(15)->withQueryString();

        $merchants = User::where('role', 'customer')
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        $metrics = [
            'total_invoices' => QrisGeneration::where('reference_id', 'like', 'INV-%')->count(),
            'paid_invoices' => QrisGeneration::where('reference_id', 'like', 'INV-%')->where('status', QrisStatus::Paid)->count(),
            'pending_invoices' => QrisGeneration::where('reference_id', 'like', 'INV-%')->where('status', QrisStatus::Pending)->count(),
            'total_volume' => (float) QrisGeneration::where('reference_id', 'like', 'INV-%')->where('status', QrisStatus::Paid)->sum('amount'),
        ];

        return Inertia::render('Admin/Invoices', [
            'invoices' => $invoices,
            'merchants' => $merchants,
            'metrics' => $metrics,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'merchant_id' => $merchantId,
            ],
            'app_base_url' => url('/'),
        ]);
    }

    /**
     * Create a new platform invoice.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'merchant_id' => 'required|exists:users,id',
            'amount' => 'required|numeric|min:1|max:50000000',
            'customer_qris_id' => 'nullable|exists:customer_qris,id',
            'custom_reference' => 'nullable|string|max:40',
            'expires_in_minutes' => 'nullable|integer|min:5|max:1440',
        ]);

        $merchant = User::findOrFail($validated['merchant_id']);
        $amount = (float) $validated['amount'];
        $fee = $merchant->getActiveFee();

        $referenceId = ! empty($validated['custom_reference'])
            ? trim($validated['custom_reference'])
            : 'INV-ADM-'.strtoupper(Str::random(8));

        // Resolve QRIS to use
        $qris = null;
        if (! empty($validated['customer_qris_id'])) {
            $qris = CustomerQris::where('id', $validated['customer_qris_id'])
                ->where('user_id', $merchant->id)
                ->first();
        }

        if (! $qris) {
            $qris = CustomerQris::where('user_id', $merchant->id)->where('is_active', true)->first();
        }

        if (! $qris) {
            return back()->with('error', 'Merchant belum memiliki QRIS aktif.');
        }

        $uniqueCode = random_int(1, 499);
        $finalAmount = $amount + $uniqueCode;
        $expiresAt = now()->addMinutes($validated['expires_in_minutes'] ?? 60);

        try {
            $dynamicPayload = $this->qrisService->modifyPayloadAmount($qris->payload, $finalAmount);
            $qrSvg = $this->qrisService->generateSvg($dynamicPayload);
        } catch (Throwable $e) {
            return back()->with('error', 'Gagal memproses QRIS: '.$e->getMessage());
        }

        QrisGeneration::create([
            'user_id' => $merchant->id,
            'customer_qris_id' => $qris->id,
            'reference_id' => $referenceId,
            'amount' => $finalAmount,
            'fee_charged' => $fee,
            'dynamic_payload' => $dynamicPayload,
            'status' => QrisStatus::Pending,
        ]);

        return redirect()->route('admin.invoices.index')
            ->with('success', "Tagihan {$referenceId} berhasil diterbitkan sebesar Rp ".number_format($finalAmount, 0, ',', '.'));
    }
}
