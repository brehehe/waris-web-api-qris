<?php

namespace App\Http\Controllers\Merchant;

use App\Enums\QrisStatus;
use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\ListenerDevice;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Models\WalletTransaction;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Merchant Portal Overview Dashboard.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();
        $user->loadMissing('wallet');

        $today = now()->startOfDay();

        $stats = [
            'balance' => (float) ($user->wallet?->balance ?? 0.0),
            'active_fee' => $user->getActiveFee(),
            'today_generations' => QrisGeneration::where('user_id', $user->id)->where('created_at', '>=', $today)->count(),
            'today_paid' => QrisGeneration::where('user_id', $user->id)->where('status', QrisStatus::Paid)->where('paid_at', '>=', $today)->count(),
            'today_fees' => (float) QrisGeneration::where('user_id', $user->id)->where('created_at', '>=', $today)->sum('fee_charged'),
            'active_qris_count' => CustomerQris::where('user_id', $user->id)->where('is_active', true)->count(),
            'online_devices' => ListenerDevice::where('user_id', $user->id)->where('is_online', true)->count(),
            'total_devices' => ListenerDevice::where('user_id', $user->id)->count(),
        ];

        $recentTransactions = QrisGeneration::with('customerQris:id,qris_code,label')
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        $recentMutations = WalletTransaction::where('wallet_id', $user->wallet?->id)
            ->orderByDesc('created_at')
            ->limit(5)
            ->get();

        return Inertia::render('Merchant/Dashboard', [
            'stats' => $stats,
            'recent_transactions' => $recentTransactions,
            'recent_mutations' => $recentMutations,
            'recentTransactions' => $recentTransactions,
            'recentMutations' => $recentMutations,
        ]);
    }
}
