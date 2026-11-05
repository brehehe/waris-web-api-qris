<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Inertia\Inertia;
use Inertia\Response;

class DocumentationController extends Controller
{
    /**
     * Display the Interactive API Documentation page.
     */
    public function index(): Response
    {
        $defaultFee = (float) SystemSetting::get('default_fee_per_generate', 100.00);

        return Inertia::render('Docs', [
            'base_url' => url('/api/v1'),
            'default_fee' => $defaultFee,
        ]);
    }
}
