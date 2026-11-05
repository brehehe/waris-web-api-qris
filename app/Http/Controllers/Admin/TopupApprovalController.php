<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TopupRequest;
use App\Models\User;
use App\Services\WalletService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class TopupApprovalController extends Controller
{
    public function __construct(
        protected WalletService $walletService
    ) {}

    /**
     * Display the Topup verification queue.
     */
    public function index(Request $request): Response
    {
        $status = $request->input('status', 'pending');

        $query = TopupRequest::with(['user:id,name,email,phone', 'approvedBy:id,name']);

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $topups = $query->orderByDesc('created_at')->paginate(20);

        return Inertia::render('Admin/Topups', [
            'topups' => $topups,
            'current_status' => $status,
        ]);
    }

    /**
     * Approve topup request and atomically credit user's wallet.
     */
    public function approve(TopupRequest $topup): RedirectResponse
    {
        /** @var User $admin */
        $admin = auth()->user();

        try {
            $this->walletService->approveTopup($topup, $admin);

            return back()->with('success', "Topup {$topup->invoice_number} sebesar Rp ".number_format($topup->amount, 0, ',', '.').' berhasil disetujui! Saldo merchant telah bertambah.');
        } catch (Throwable $e) {
            return back()->withErrors(['approval' => 'Gagal menyetujui topup: '.$e->getMessage()]);
        }
    }

    /**
     * Reject topup request.
     */
    public function reject(Request $request, TopupRequest $topup): RedirectResponse
    {
        /** @var User $admin */
        $admin = auth()->user();

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $this->walletService->rejectTopup($topup, $admin, $validated['reason']);

        return back()->with('success', "Topup {$topup->invoice_number} telah ditolak.");
    }
}
