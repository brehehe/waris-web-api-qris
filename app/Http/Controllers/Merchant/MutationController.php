<?php

namespace App\Http\Controllers\Merchant;

use App\Http\Controllers\Controller;
use App\Models\ListenerNotification;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MutationController extends Controller
{
    /**
     * Display live incoming mutations captured by HP Pendamping.
     */
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = auth()->user();

        $bank = $request->input('bank');
        $status = $request->input('status', 'all');

        $deviceIds = $user->listenerDevices()->pluck('id');

        $query = ListenerNotification::with([
            'device:id,device_name,device_model',
            'matchedGeneration:id,reference_id,amount,status',
        ])
            ->whereIn('listener_device_id', $deviceIds);

        if ($bank && $bank !== 'all') {
            $query->where('bank_name', $bank);
        }

        if ($status && $status !== 'all') {
            $query->where('match_status', $status);
        }

        $mutations = $query->orderByDesc('captured_at')->paginate(20)->withQueryString();

        $metrics = [
            'total_mutations' => ListenerNotification::whereIn('listener_device_id', $deviceIds)->count(),
            'matched_count' => ListenerNotification::whereIn('listener_device_id', $deviceIds)->where('match_status', 'matched')->count(),
            'total_amount_in' => (float) ListenerNotification::whereIn('listener_device_id', $deviceIds)->where('match_status', 'matched')->sum('amount'),
            'today_count' => ListenerNotification::whereIn('listener_device_id', $deviceIds)->where('captured_at', '>=', now()->startOfDay())->count(),
        ];

        return Inertia::render('Merchant/Mutations', [
            'mutations' => $mutations,
            'filters' => [
                'bank' => $bank,
                'status' => $status,
            ],
            'metrics' => $metrics,
        ]);
    }
}
