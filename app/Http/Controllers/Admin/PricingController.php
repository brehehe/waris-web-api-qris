<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\QrisGeneration;
use App\Models\SystemSetting;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class PricingController extends Controller
{
    /**
     * Display the Platform Pricing & Economic Model Overview.
     */
    public function index(): Response
    {
        $defaultFee = (float) SystemSetting::get('default_fee_per_generate', 100.00);
        $totalGenerations = QrisGeneration::count();
        $totalRevenue = (float) QrisGeneration::sum('fee_charged');

        $totalMerchants = User::where('role', 'customer')->count();
        $customFeeMerchantsCount = User::where('role', 'customer')->whereNotNull('custom_fee_per_generate')->count();

        return Inertia::render('Admin/Pricing', [
            'default_fee' => $defaultFee,
            'total_generations' => $totalGenerations,
            'total_revenue' => $totalRevenue,
            'total_merchants' => $totalMerchants,
            'custom_fee_merchants_count' => $customFeeMerchantsCount,
        ]);
    }
}
