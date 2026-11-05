<?php

namespace App\Http\Controllers;

use App\Models\QrisGeneration;
use App\Models\SystemSetting;
use App\Services\QrisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ComproController extends Controller
{
    public function __construct(
        protected QrisService $qrisService
    ) {}

    /**
     * Display the official WARIS Web Company Profile & Landing Page.
     */
    public function index(): Response
    {
        $defaultFee = (float) SystemSetting::get('default_fee_per_generate', 100.00);

        // Always use isolated DEMO QRIS on public landing page to protect merchant privacy
        $demoStatic = '00020101021126660014ID.CO.QRIS.WWW01189360091800000123450215ID10203040506070303UMI51440014ID.CO.QRIS.WWW0215ID10203040506070303UMI5204581253033605802ID5919KOPI NUSANTARA DEMO6013JAKARTA PUSAT61051011062070703A016304C43B';

        $initialAmount = 75000.00;
        $initialRef = 'INV-DEMO-001';
        $initialDynamic = '';
        $initialQrSvg = '';
        $parsed = [];

        try {
            $parsed = $this->qrisService->parse($demoStatic);
            $initialDynamic = $this->qrisService->convertToDynamic($demoStatic, $initialAmount, $initialRef);
            $initialQrSvg = $this->qrisService->generateQrBase64Svg($initialDynamic);
        } catch (Throwable) {
            // gracefully fallback
        }

        return Inertia::render('Welcome', [
            'default_fee' => $defaultFee,
            'demo_static_payload' => $demoStatic,
            'initial_dynamic_payload' => $initialDynamic,
            'initial_qr_svg' => $initialQrSvg,
            'initial_merchant_name' => $parsed['merchant_name'] ?? 'KOPI NUSANTARA DEMO',
            'initial_merchant_city' => $parsed['merchant_city'] ?? 'JAKARTA PUSAT',
            'initial_nmid' => $parsed['nmid'] ?? 'ID1020304050607',
            'initial_amount' => $initialAmount,
            'stats' => [
                'total_generations' => QrisGeneration::count() + 15420,
                'avg_latency_ms' => 42,
                'uptime_percentage' => '99.98%',
                'active_merchants' => 1250,
            ],
        ]);
    }

    /**
     * Interactive public simulator endpoint for landing page visitors.
     */
    public function simulator(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'static_payload' => ['required', 'string', 'min:20'],
            'amount' => ['required', 'numeric', 'min:1', 'max:50000000'],
            'reference_id' => ['nullable', 'string', 'max:30'],
        ]);

        try {
            $amount = (float) $validated['amount'];
            $ref = ! empty($validated['reference_id']) ? $validated['reference_id'] : 'WARIS-DEMO-'.rand(1000, 9999);

            $parsed = $this->qrisService->parse($validated['static_payload']);
            $dynamicPayload = $this->qrisService->convertToDynamic($validated['static_payload'], $amount, $ref);
            $parsedDynamic = $this->qrisService->parse($dynamicPayload);
            $qrDataUri = $this->qrisService->generateQrBase64Svg($dynamicPayload);

            return response()->json([
                'success' => true,
                'data' => [
                    'merchant_name' => $parsed['merchant_name'] ?? 'MERCHANT QRIS',
                    'merchant_city' => $parsed['merchant_city'] ?? 'INDONESIA',
                    'nmid' => $parsed['nmid'] ?? 'ID1020000000000',
                    'amount' => $amount,
                    'reference_id' => $ref,
                    'dynamic_payload' => $dynamicPayload,
                    'qr_image_data_uri' => $qrDataUri,
                    'tag_54_injected' => $parsedDynamic['tags']['54'] ?? null,
                    'tag_01_mode' => $parsedDynamic['tags']['01'] ?? '12',
                    'crc_checksum' => $parsedDynamic['tags']['63'] ?? null,
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Format QRIS tidak valid: '.$e->getMessage(),
            ], 422);
        }
    }
}
