<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QrisStatus;
use App\Http\Controllers\Controller;
use App\Models\QrisGeneration;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    /**
     * Display all QRIS generations & transactions across the platform.
     */
    public function index(Request $request): Response
    {
        $search = $request->input('search');
        $status = $request->input('status', 'all');
        $merchantId = $request->input('merchant_id');

        $query = QrisGeneration::with(['user:id,name,email,phone', 'customerQris:id,qris_code,label']);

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

        $transactions = $query->orderByDesc('created_at')->paginate(20)->withQueryString();

        $merchants = User::where('role', 'customer')
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        $totalCount = QrisGeneration::count();
        $paidCount = QrisGeneration::where('status', QrisStatus::Paid)->count();
        $successRate = $totalCount > 0 ? round(($paidCount / $totalCount) * 100, 1) : 0;

        $metrics = [
            'total_transactions' => $totalCount,
            'paid_transactions' => $paidCount,
            'pending_transactions' => QrisGeneration::where('status', QrisStatus::Pending)->count(),
            'total_gmv' => (float) QrisGeneration::where('status', QrisStatus::Paid)->sum('amount'),
            'total_fees_collected' => (float) QrisGeneration::sum('fee_charged'),
            'success_rate' => $successRate,
        ];

        return Inertia::render('Admin/Transactions', [
            'transactions' => $transactions,
            'merchants' => $merchants,
            'metrics' => $metrics,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'merchant_id' => $merchantId,
            ],
        ]);
    }
}
