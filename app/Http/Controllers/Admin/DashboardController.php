<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TopupStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\ListenerDevice;
use App\Models\QrisGeneration;
use App\Models\TopupRequest;
use App\Models\User;
use App\Models\Wallet;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Super Admin Master Control Overview.
     */
    public function index(): Response
    {
        $stats = [
            'total_merchants' => User::where('role', UserRole::Customer)->count(),
            'total_floating_balance' => (float) Wallet::sum('balance'),
            'total_generations' => QrisGeneration::count(),
            'total_revenue_fees' => (float) QrisGeneration::sum('fee_charged'),
            'pending_topup_count' => TopupRequest::where('status', TopupStatus::Pending)->count(),
            'active_qris_total' => CustomerQris::where('is_active', true)->count(),
            'online_listeners' => ListenerDevice::where('is_online', true)->count(),
        ];

        $pendingTopups = TopupRequest::with('user:id,name,email,phone')
            ->where('status', TopupStatus::Pending)
            ->orderBy('created_at', 'asc')
            ->limit(5)
            ->get();

        $recentGenerations = QrisGeneration::with(['user:id,name,email,phone', 'customerQris:id,qris_code'])
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'pending_topups' => $pendingTopups,
            'recent_generations' => $recentGenerations,
        ]);
    }
}
