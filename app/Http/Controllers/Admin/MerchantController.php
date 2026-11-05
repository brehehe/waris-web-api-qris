<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MerchantController extends Controller
{
    /**
     * Display the list of registered merchants.
     */
    public function index(Request $request): Response
    {
        $search = $request->input('search');

        $query = User::where('role', UserRole::Customer)
            ->with('wallet:id,user_id,balance')
            ->withCount(['customerQris', 'qrisGenerations', 'listenerDevices']);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'ilike', "%{$search}%")
                    ->orWhere('email', 'ilike', "%{$search}%")
                    ->orWhere('phone', 'ilike', "%{$search}%");
            });
        }

        $merchants = $query->orderByDesc('created_at')->paginate(20);
        $defaultFee = (float) SystemSetting::get('default_fee_per_generate', 100.00);

        return Inertia::render('Admin/Merchants', [
            'merchants' => $merchants,
            'default_fee' => $defaultFee,
            'search' => $search,
        ]);
    }

    /**
     * Set a custom fee per generate for a specific merchant.
     */
    public function updateFee(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'custom_fee' => ['nullable', 'numeric', 'min:0', 'max:5000'],
        ]);

        $customFee = $validated['custom_fee'] !== null ? (float) $validated['custom_fee'] : null;

        $user->update([
            'custom_fee_per_generate' => $customFee,
        ]);

        $msg = $customFee !== null
            ? 'Biaya khusus berhasil diatur ke Rp '.number_format($customFee, 0, ',', '.').' per generate.'
            : 'Biaya khusus dihapus, kembali ke tarif default platform.';

        return back()->with('success', $msg);
    }

    /**
     * Toggle active/suspended status of a merchant.
     */
    public function toggleStatus(User $user): RedirectResponse
    {
        $user->update([
            'is_active' => ! $user->is_active,
        ]);

        $statusText = $user->is_active ? 'diaktifkan kembali' : 'disuspend (dinonaktifkan)';

        return back()->with('success', "Akun merchant {$user->name} berhasil {$statusText}.");
    }
}
