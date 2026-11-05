<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QrisStatus;
use App\Http\Controllers\Controller;
use App\Models\QrisGeneration;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentLinkController extends Controller
{
    /**
     * Display all payment links across the platform.
     */
    public function index(Request $request): Response
    {
        $search = $request->input('search');
        $status = $request->input('status', 'all');
        $merchantId = $request->input('merchant_id');

        $query = QrisGeneration::with(['user:id,name,email,phone', 'customerQris:id,qris_code,label'])
            ->where('reference_id', 'like', 'PAY-%');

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

        $links = $query->orderByDesc('created_at')->paginate(15)->withQueryString();

        $merchants = User::where('role', 'customer')
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        $metrics = [
            'total_links' => QrisGeneration::where('reference_id', 'like', 'PAY-%')->count(),
            'paid_links' => QrisGeneration::where('reference_id', 'like', 'PAY-%')->where('status', QrisStatus::Paid)->count(),
            'pending_links' => QrisGeneration::where('reference_id', 'like', 'PAY-%')->where('status', QrisStatus::Pending)->count(),
            'total_volume' => (float) QrisGeneration::where('reference_id', 'like', 'PAY-%')->where('status', QrisStatus::Paid)->sum('amount'),
        ];

        return Inertia::render('Admin/PaymentLinks', [
            'links' => $links,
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
}
