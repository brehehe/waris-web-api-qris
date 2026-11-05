<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\QrisService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class SettingController extends Controller
{
    public function __construct(
        protected QrisService $qrisService
    ) {}

    /**
     * Display the System Settings control page.
     */
    public function index(): Response
    {
        $defaultFee = (float) SystemSetting::get('default_fee_per_generate', 100.00);
        $minTopup = (float) SystemSetting::get('min_topup_amount', 10000.00);
        $bankAccounts = json_decode((string) SystemSetting::get('bank_transfer_accounts', '[]'), true);

        $qrisImage = SystemSetting::get('qris_topup_image', null);
        $qrisPayload = SystemSetting::get('qris_topup_payload', null);

        // Auto-decode payload if image exists but payload string is not yet stored
        if (empty($qrisPayload) && ! empty($qrisImage)) {
            $imageFullPath = public_path(ltrim($qrisImage, '/'));
            $decodedFromImage = $this->qrisService->decodeFromImage($imageFullPath);
            if (! empty($decodedFromImage)) {
                $qrisPayload = $decodedFromImage;
                SystemSetting::set('qris_topup_payload', $decodedFromImage);
                try {
                    $parsed = $this->qrisService->parse($decodedFromImage);
                    if (! empty($parsed['merchant_name'])) {
                        SystemSetting::set('qris_topup_merchant_name', $parsed['merchant_name']);
                    }
                    if (! empty($parsed['merchant_city'])) {
                        SystemSetting::set('qris_topup_merchant_city', $parsed['merchant_city']);
                    }
                    if (! empty($parsed['nmid'])) {
                        SystemSetting::set('qris_topup_nmid', $parsed['nmid']);
                    }
                } catch (Throwable) {
                    // Ignore
                }
            }
        }

        $qrisMerchantName = SystemSetting::get('qris_topup_merchant_name', 'WARIS TEKNOLOGI INDONESIA');
        $qrisMerchantCity = SystemSetting::get('qris_topup_merchant_city', 'JAKARTA');
        $qrisNmid = SystemSetting::get('qris_topup_nmid', 'ID1020000012345');
        $qrisInstructions = SystemSetting::get(
            'qris_topup_instructions',
            'Pindai QRIS resmi di atas menggunakan aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau E-Wallet (GoPay, OVO, DANA, ShopeePay). Pastikan nominal pembayaran sesuai dengan tiket tagihan deposit.'
        );

        $qrisSvgPreview = null;
        if (! empty($qrisPayload)) {
            try {
                $qrisSvgPreview = $this->qrisService->generateQrBase64Svg($qrisPayload);
            } catch (Throwable) {
                // Ignore invalid raw payload preview gracefully
            }
        }

        return Inertia::render('Admin/Settings', [
            'default_fee' => $defaultFee,
            'min_topup' => $minTopup,
            'bank_accounts' => $bankAccounts,
            'qris_topup_image' => $qrisImage,
            'qris_topup_payload' => $qrisPayload,
            'qris_topup_merchant_name' => $qrisMerchantName,
            'qris_topup_merchant_city' => $qrisMerchantCity,
            'qris_topup_nmid' => $qrisNmid,
            'qris_topup_instructions' => $qrisInstructions,
            'qris_svg_preview' => $qrisSvgPreview,
        ]);
    }

    /**
     * Update global system settings.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'default_fee' => ['required', 'numeric', 'min:0', 'max:5000'],
            'min_topup' => ['required', 'numeric', 'min:1000', 'max:10000000'],
            'bank_accounts' => ['nullable', 'array'],
            'qris_image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:5120'],
            'remove_qris_image' => ['nullable', 'boolean'],
            'qris_topup_payload' => ['nullable', 'string'],
            'qris_topup_merchant_name' => ['nullable', 'string', 'max:100'],
            'qris_topup_merchant_city' => ['nullable', 'string', 'max:50'],
            'qris_topup_nmid' => ['nullable', 'string', 'max:50'],
            'qris_topup_instructions' => ['nullable', 'string', 'max:1000'],
        ]);

        SystemSetting::set('default_fee_per_generate', (string) $validated['default_fee']);
        SystemSetting::set('min_topup_amount', (string) $validated['min_topup']);

        if (isset($validated['bank_accounts'])) {
            SystemSetting::set('bank_transfer_accounts', $validated['bank_accounts']);
        }

        $autoDetectedMessage = null;

        // Handle QRIS Image Upload
        if ($request->hasFile('qris_image')) {
            $file = $request->file('qris_image');
            $filename = 'admin_qris_'.time().'.'.$file->getClientOriginalExtension();
            $path = $file->storeAs('admin_qris', $filename, 'public');
            SystemSetting::set('qris_topup_image', '/storage/'.$path);

            // Automatically decode QR code from the uploaded poster image
            $uploadedFullPath = storage_path('app/public/'.$path);
            $decodedPayload = $this->qrisService->decodeFromImage($uploadedFullPath);

            if (! empty($decodedPayload)) {
                SystemSetting::set('qris_topup_payload', $decodedPayload);
                $validated['qris_topup_payload'] = $decodedPayload;

                try {
                    $parsed = $this->qrisService->parse($decodedPayload);
                    if (! empty($parsed['merchant_name'])) {
                        SystemSetting::set('qris_topup_merchant_name', $parsed['merchant_name']);
                        $validated['qris_topup_merchant_name'] = $parsed['merchant_name'];
                    }
                    if (! empty($parsed['merchant_city'])) {
                        SystemSetting::set('qris_topup_merchant_city', $parsed['merchant_city']);
                        $validated['qris_topup_merchant_city'] = $parsed['merchant_city'];
                    }
                    if (! empty($parsed['nmid'])) {
                        SystemSetting::set('qris_topup_nmid', $parsed['nmid']);
                        $validated['qris_topup_nmid'] = $parsed['nmid'];
                    }
                    $autoDetectedMessage = "Barcode QRIS berhasil dibaca otomatis dari gambar: Toko {$parsed['merchant_name']} (NMID: {$parsed['nmid']}).";
                } catch (Throwable) {
                    // Ignore
                }
            }
        } elseif (! empty($validated['remove_qris_image'])) {
            $oldImage = SystemSetting::get('qris_topup_image');
            if ($oldImage && str_starts_with($oldImage, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $oldImage));
            }
            SystemSetting::set('qris_topup_image', '');
        }

        // Handle QRIS Meta & Payload
        if (isset($validated['qris_topup_payload'])) {
            $payload = trim($validated['qris_topup_payload']);
            SystemSetting::set('qris_topup_payload', $payload);

            // Auto-extract metadata if payload is valid EMVCo
            if (! empty($payload)) {
                try {
                    $parsed = $this->qrisService->parse($payload);
                    if (! empty($parsed['merchant_name']) && empty($validated['qris_topup_merchant_name'])) {
                        SystemSetting::set('qris_topup_merchant_name', $parsed['merchant_name']);
                    }
                    if (! empty($parsed['merchant_city']) && empty($validated['qris_topup_merchant_city'])) {
                        SystemSetting::set('qris_topup_merchant_city', $parsed['merchant_city']);
                    }
                    if (! empty($parsed['nmid']) && empty($validated['qris_topup_nmid'])) {
                        SystemSetting::set('qris_topup_nmid', $parsed['nmid']);
                    }
                } catch (Throwable) {
                    // Ignore parsing error on raw input
                }
            }
        }

        if (isset($validated['qris_topup_merchant_name'])) {
            SystemSetting::set('qris_topup_merchant_name', $validated['qris_topup_merchant_name']);
        }
        if (isset($validated['qris_topup_merchant_city'])) {
            SystemSetting::set('qris_topup_merchant_city', $validated['qris_topup_merchant_city']);
        }
        if (isset($validated['qris_topup_nmid'])) {
            SystemSetting::set('qris_topup_nmid', $validated['qris_topup_nmid']);
        }
        if (isset($validated['qris_topup_instructions'])) {
            SystemSetting::set('qris_topup_instructions', $validated['qris_topup_instructions']);
        }

        $successMessage = $autoDetectedMessage
            ? "Pengaturan disimpan. {$autoDetectedMessage}"
            : 'Pengaturan sistem & QRIS topup berhasil diperbarui.';

        return back()->with('success', $successMessage);
    }
}
