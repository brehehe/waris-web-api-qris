<?php

namespace App\Http\Controllers\Merchant;

use App\Http\Controllers\Controller;
use App\Models\CustomerQris;
use App\Models\User;
use App\Services\QrisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class QrisController extends Controller
{
    public function __construct(
        protected QrisService $qrisService
    ) {}

    /**
     * Display the merchant's list of QRIS.
     */
    public function index(): Response
    {
        /** @var User $user */
        $user = auth()->user();

        $qrisList = CustomerQris::where('user_id', $user->id)
            ->withCount('generations')
            ->orderByDesc('created_at')
            ->get();

        return Inertia::render('Merchant/Qris', [
            'qris_list' => $qrisList,
        ]);
    }

    /**
     * Decode an uploaded QRIS image file and return extracted EMVCo payload and merchant metadata.
     */
    public function decodeImage(Request $request): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'file', 'image', 'max:10240'],
        ]);

        $file = $request->file('image');
        if (! $file || ! $file->isValid()) {
            return response()->json([
                'success' => false,
                'message' => 'File gambar tidak valid atau rusak.',
            ], 422);
        }

        try {
            $decodedPayload = $this->qrisService->decodeFromImage($file->getRealPath());

            if (empty($decodedPayload)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Kode QRIS tidak terdeteksi pada gambar. Pastikan gambar jelas, barcode terlihat penuh, dan tidak terlalu buram.',
                ], 422);
            }

            $parsed = $this->qrisService->parse($decodedPayload);

            return response()->json([
                'success' => true,
                'raw_payload' => $decodedPayload,
                'merchant_name' => $parsed['merchant_name'],
                'merchant_city' => $parsed['merchant_city'],
                'postal_code' => $parsed['postal_code'],
                'mcc' => $parsed['mcc'],
                'currency' => $parsed['currency'],
                'nmid' => $parsed['nmid'],
                'is_valid_crc' => $parsed['is_valid_crc'],
                'amount' => isset($parsed['tags']['54']) ? (float) $parsed['tags']['54'] : null,
                'point_of_initiation' => ($parsed['tags']['01'] ?? '') === '12' ? 'dynamic' : 'static',
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal membaca kode QRIS: '.$e->getMessage(),
            ], 422);
        }
    }

    /**
     * Store a new static QRIS for the merchant.
     */
    public function store(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = auth()->user();

        $validated = $request->validate([
            'label' => ['required', 'string', 'max:100'],
            'qris_code' => [
                'nullable',
                'string',
                'max:50',
                'alpha_dash',
                Rule::unique('customer_qris', 'qris_code')->where(fn ($q) => $q->where('user_id', $user->id)),
            ],
            'raw_static_payload' => ['nullable', 'string', 'min:20'],
            'raw_payload' => ['nullable', 'string', 'min:20'],
            'image' => ['nullable', 'file', 'image', 'max:10240'],
        ]);

        $rawPayload = trim((string) ($validated['raw_static_payload'] ?? $validated['raw_payload'] ?? ''));

        if (empty($rawPayload) && $request->hasFile('image')) {
            $decoded = $this->qrisService->decodeFromImage($request->file('image')->getRealPath());
            if (! empty($decoded)) {
                $rawPayload = $decoded;
            }
        }

        if (empty($rawPayload)) {
            return back()->withErrors([
                'raw_payload' => 'Payload QRIS wajib diisi atau unggah foto barcode QRIS yang jelas.',
            ])->withInput();
        }

        $qrisCode = ! empty($validated['qris_code'])
            ? strtoupper(trim($validated['qris_code']))
            : 'QRS-'.strtoupper(Str::random(6));

        try {
            $parsed = $this->qrisService->parse($rawPayload);

            CustomerQris::create([
                'user_id' => $user->id,
                'qris_code' => $qrisCode,
                'label' => trim($validated['label']),
                'raw_static_payload' => $rawPayload,
                'merchant_name' => $parsed['merchant_name'],
                'nmid' => $parsed['nmid'],
                'merchant_city' => $parsed['merchant_city'],
                'postal_code' => $parsed['postal_code'],
                'is_active' => true,
            ]);

            return back()->with('success', "QRIS '{$qrisCode}' berhasil ditambahkan!");
        } catch (Throwable $e) {
            return back()->withErrors([
                'raw_static_payload' => 'Format string QRIS tidak valid atau rusak: '.$e->getMessage(),
            ])->withInput();
        }
    }

    /**
     * Toggle active/inactive status of a QRIS.
     */
    public function toggle(CustomerQris $qris): RedirectResponse
    {
        if ($qris->user_id !== auth()->id()) {
            abort(403);
        }

        $qris->update(['is_active' => ! $qris->is_active]);

        $statusText = $qris->is_active ? 'diaktifkan' : 'dinonaktifkan';

        return back()->with('success', "QRIS '{$qris->qris_code}' berhasil {$statusText}.");
    }

    /**
     * Delete (soft-delete) a QRIS.
     */
    public function destroy(CustomerQris $qris): RedirectResponse
    {
        if ($qris->user_id !== auth()->id()) {
            abort(403);
        }

        $qris->delete();

        return back()->with('success', "QRIS '{$qris->qris_code}' berhasil dihapus.");
    }
}
