<?php

namespace App\Http\Controllers\Merchant;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class PricingController extends Controller
{
    /**
     * Display "Biaya & Cara Kerja" pricing and operational explanation.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();
        $user->loadMissing('wallet');

        $activeFee = $user->getActiveFee();
        $defaultFee = (float) SystemSetting::get('default_fee_per_generate', 100.00);
        $minTopup = (float) SystemSetting::get('min_topup_amount', 10000.00);

        return Inertia::render('Merchant/Pricing', [
            'active_fee' => $activeFee,
            'default_fee' => $defaultFee,
            'min_topup' => $minTopup,
            'balance' => (float) ($user->wallet?->balance ?? 0.0),
        ]);
    }
}
