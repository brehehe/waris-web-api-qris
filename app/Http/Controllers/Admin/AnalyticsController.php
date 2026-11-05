<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QrisStatus;
use App\Http\Controllers\Controller;
use App\Models\ListenerNotification;
use App\Models\QrisGeneration;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    /**
     * Display comprehensive platform-wide analytics & GMV metrics.
     */
    public function index(): Response
    {
        $totalPaidGenerations = QrisGeneration::where('status', QrisStatus::Paid)->count();
        $totalGenerations = QrisGeneration::count();
        $successRate = $totalGenerations > 0 ? round(($totalPaidGenerations / $totalGenerations) * 100, 1) : 0;

        $totalGmv = (float) QrisGeneration::where('status', QrisStatus::Paid)->sum('amount');
        $totalFeesEarned = (float) QrisGeneration::sum('fee_charged');
        $totalFloatingBalance = (float) Wallet::sum('balance');

        // Top 5 Merchants by Volume
        $topMerchants = User::where('role', 'customer')
            ->withCount(['qrisGenerations as total_generations'])
            ->withSum(['qrisGenerations as total_gmv' => function ($q) {
                $q->where('status', QrisStatus::Paid);
            }], 'amount')
            ->orderByDesc('total_gmv')
            ->limit(5)
            ->get(['id', 'name', 'email', 'created_at']);

        // Bank distribution from Listener Notifications
        $bankDistribution = ListenerNotification::select('bank_name', DB::raw('count(*) as count'), DB::raw('sum(amount) as total_amount'))
            ->groupBy('bank_name')
            ->orderByDesc('count')
            ->get();

        // Daily volume for the last 7 days (Database-agnostic, supporting PostgreSQL, MySQL & SQLite)
        $sevenDaysAgo = now()->subDays(6)->startOfDay();
        $recentGenerations = QrisGeneration::where('created_at', '>=', $sevenDaysAgo)
            ->get(['created_at', 'status', 'amount', 'fee_charged']);

        $groupedByDay = $recentGenerations->groupBy(fn ($item) => $item->created_at->format('Y-m-d'));

        $dailyVolume = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->format('Y-m-d');
            $dayItems = $groupedByDay->get($date, collect());

            $dailyVolume[] = [
                'date' => $date,
                'total' => $dayItems->count(),
                'gmv' => (float) $dayItems->filter(fn ($item) => $item->status === QrisStatus::Paid || $item->status === 'paid')->sum('amount'),
                'fees' => (float) $dayItems->sum('fee_charged'),
            ];
        }

        return Inertia::render('Admin/Analytics', [
            'metrics' => [
                'total_gmv' => $totalGmv,
                'total_fees_earned' => $totalFeesEarned,
                'total_generations' => $totalGenerations,
                'total_paid' => $totalPaidGenerations,
                'success_rate' => $successRate,
                'total_floating_balance' => $totalFloatingBalance,
            ],
            'top_merchants' => $topMerchants,
            'bank_distribution' => $bankDistribution,
            'daily_volume' => $dailyVolume,
        ]);
    }
}
