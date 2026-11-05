<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ListenerNotification;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MutationController extends Controller
{
    /**
     * Display live incoming mutations captured across the entire platform.
     */
    public function index(Request $request): Response
    {
        $bank = $request->input('bank');
        $status = $request->input('status', 'all');
        $search = $request->input('search');

        $query = ListenerNotification::with([
            'device:id,user_id,device_name,device_model,is_online',
            'device.user:id,name,email',
            'matchedGeneration:id,reference_id,amount,status',
        ]);

        if ($bank && $bank !== 'all') {
            $query->where('bank_name', $bank);
        }

        if ($status && $status !== 'all') {
            $query->where('match_status', $status);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('sender_name', 'like', "%{$search}%")
                    ->orWhere('raw_text', 'like', "%{$search}%")
                    ->orWhereHas('device.user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $mutations = $query->orderByDesc('captured_at')->paginate(20)->withQueryString();

        $metrics = [
            'total_mutations' => ListenerNotification::count(),
            'matched_count' => ListenerNotification::where('match_status', 'matched')->count(),
            'total_amount_in' => (float) ListenerNotification::where('match_status', 'matched')->sum('amount'),
            'today_count' => ListenerNotification::where('captured_at', '>=', now()->startOfDay())->count(),
        ];

        return Inertia::render('Admin/Mutations', [
            'mutations' => $mutations,
            'metrics' => $metrics,
            'filters' => [
                'bank' => $bank,
                'status' => $status,
                'search' => $search,
            ],
        ]);
    }
}
