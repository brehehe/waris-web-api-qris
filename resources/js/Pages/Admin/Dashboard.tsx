import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import {
    CheckSquare,
    AlertCircle,
    DollarSign,
    Wallet,
    Users,
    Smartphone,
    ArrowUpRight,
    Copy,
    Check,
    Clock,
    QrCode,
} from 'lucide-react';

interface Stats {
    total_merchants: number;
    total_floating_balance: number;
    total_generations: number;
    total_revenue_fees: number;
    pending_topup_count: number;
    active_qris_total: number;
    online_listeners: number;
}

interface PendingTopup {
    id: string;
    invoice_number: string;
    amount: number;
    total_pay: number;
    payment_method: string;
    created_at: string;
    user?: {
        id: string;
        name: string;
        email: string;
    };
}

interface RecentGen {
    id: string;
    reference_id: string;
    amount: number;
    final_amount: number;
    status: string;
    fee_charged: number;
    created_at: string;
    user?: {
        id: string;
        name: string;
        email: string;
    };
    customer_qris?: {
        id: string;
        qris_code: string;
    };
}

interface Props {
    stats?: Stats;
    pending_topups?: PendingTopup[];
    recent_generations?: RecentGen[];
}

export default function AdminDashboard({
    stats = {
        total_merchants: 0,
        total_floating_balance: 0,
        total_generations: 0,
        total_revenue_fees: 0,
        pending_topup_count: 0,
        active_qris_total: 0,
        online_listeners: 0,
    },
    pending_topups = [],
    recent_generations = [],
}: Props) {
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(text);
        setTimeout(() => setCopiedId(null), 2000);
    };

    return (
        <AdminLayout
            title="Overview Master Kontrol"
            subtitle="Ringkasan metrik ekosistem transaksi platform, saldo mengendap, dan antrean verifikasi topup merchant"
            headerAction={
                <div className="flex items-center gap-2">
                    <Link href="/admin/topups">
                        <Button
                            variant={stats.pending_topup_count > 0 ? 'danger' : 'secondary'}
                            size="sm"
                            leftIcon={<CheckSquare className="size-4" />}
                        >
                            Antrean Topup ({stats.pending_topup_count})
                        </Button>
                    </Link>
                </div>
            }
        >
            <Head title="Master Control - WARIS Admin" />

            {/* Standard Enterprise Metric Cards (Adaptive 2 Col Mobile, 4 Col Desktop) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* Total Revenue Fees */}
                <Card className="p-3.5 sm:p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 block truncate">
                                Total Fee Platform
                            </span>
                            <div className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-emerald-600 tabular-nums truncate">
                                Rp {stats.total_revenue_fees.toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div className="size-8 sm:size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80 shrink-0">
                            <DollarSign className="size-4 sm:size-5" />
                        </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] sm:text-xs text-slate-500 pt-2.5 border-t border-slate-100">
                        <span>Generate:</span>
                        <span className="font-semibold text-slate-700 tabular-nums">
                            {stats.total_generations.toLocaleString('id-ID')}
                        </span>
                    </div>
                </Card>

                {/* Total Floating Balance */}
                <Card className="p-3.5 sm:p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 block truncate">
                                Saldo Float
                            </span>
                            <div className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-slate-900 tabular-nums truncate">
                                Rp {stats.total_floating_balance.toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div className="size-8 sm:size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80 shrink-0">
                            <Wallet className="size-4 sm:size-5" />
                        </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] sm:text-xs text-slate-500 pt-2.5 border-t border-slate-100">
                        <span>Kewajiban:</span>
                        <span className="text-emerald-600 font-semibold">Likuid</span>
                    </div>
                </Card>

                {/* Total Merchants */}
                <Card className="p-3.5 sm:p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 block truncate">
                                Total Merchant
                            </span>
                            <div className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-slate-900 tabular-nums truncate">
                                {stats.total_merchants.toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div className="size-8 sm:size-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center border border-sky-200/80 shrink-0">
                            <Users className="size-4 sm:size-5" />
                        </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] sm:text-xs text-slate-500 pt-2.5 border-t border-slate-100">
                        <span>QRIS:</span>
                        <span className="font-semibold text-slate-700 tabular-nums">{stats.active_qris_total} unit</span>
                    </div>
                </Card>

                {/* Android Listeners Online */}
                <Card className="p-3.5 sm:p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 block truncate">
                                HP Listeners
                            </span>
                            <div className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-emerald-600 flex items-center gap-1.5 tabular-nums truncate">
                                <span>{stats.online_listeners}</span>
                                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                            </div>
                        </div>
                        <div className="size-8 sm:size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80 shrink-0">
                            <Smartphone className="size-4 sm:size-5" />
                        </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] sm:text-xs text-slate-500 pt-2.5 border-t border-slate-100">
                        <span>Jaringan:</span>
                        <span className="font-semibold text-emerald-700">Aktif</span>
                    </div>
                </Card>
            </div>

            {/* Pending Topups Alert Queue */}
            {pending_topups.length > 0 && (
                <div className="bg-amber-50 rounded-xl p-4 sm:p-5 border border-amber-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                            <AlertCircle className="size-4 text-amber-600" />
                            <span>Ada {pending_topups.length} Permintaan Topup Menunggu Persetujuan Admin</span>
                        </div>
                        <Link
                            href="/admin/topups"
                            className="text-xs text-amber-900 hover:text-amber-950 font-semibold underline underline-offset-4 transition-colors"
                        >
                            Buka Antrean Verifikasi →
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {pending_topups.map((topup) => (
                            <div
                                key={topup.id}
                                className="p-3.5 rounded-xl bg-white border border-amber-200 shadow-2xs flex items-center justify-between"
                            >
                                <div>
                                    <span className="text-xs font-semibold text-slate-900 block">
                                        {topup.user?.name}
                                    </span>
                                    <span className="text-[11px] font-mono text-emerald-700 block font-bold tabular-nums">
                                        Rp {(topup.total_pay || topup.amount).toLocaleString('id-ID')}
                                    </span>
                                </div>
                                <Link href="/admin/topups">
                                    <Button variant="outline" size="sm">
                                        Review
                                    </Button>
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Standard Enterprise Table: Global Recent Dynamic QRIS Feed */}
            <Card className="p-0 overflow-hidden bg-white border border-slate-200 shadow-xs">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Aktivitas Generate QRIS Real-time (Seluruh Merchant)
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Memantau traffic request API gateway dan potongan fee transaksi
                        </p>
                    </div>
                    <Badge variant="purple" size="sm">
                        Live Stream
                    </Badge>
                </div>

                {recent_generations.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                        Belum ada transaksi di platform.
                    </div>
                ) : (
                    <>
                        {/* Desktop Table View (>= md) */}
                        <div className="hidden md:block overflow-x-auto w-full">
                            <table className="w-full text-left text-xs border-collapse min-w-[920px]">
                                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                    <tr>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[150px]">Merchant</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[140px]">Reference ID</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">QRIS Asal</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Nominal</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[100px]">Fee Platform</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[80px]">Status</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[100px]">Waktu</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {recent_generations.map((gen) => (
                                        <tr key={gen.id} className="hover:bg-slate-50/75 transition-colors">
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <span className="font-semibold text-slate-900 block break-words">
                                                    {gen.user?.name}
                                                </span>
                                                <span className="text-[10px] text-slate-400 block break-all">
                                                    {gen.user?.email}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {gen.reference_id}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-slate-600 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {gen.customer_qris?.qris_code || 'Auto-Rotate'}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                Rp {(gen.final_amount ?? gen.amount ?? 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-emerald-600 font-semibold tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                + Rp {(gen.fee_charged ?? 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <Badge
                                                    variant={
                                                        gen.status === 'paid'
                                                            ? 'success'
                                                            : gen.status === 'pending'
                                                            ? 'warning'
                                                            : 'neutral'
                                                    }
                                                    size="sm"
                                                >
                                                    {gen.status}
                                                </Badge>
                                            </td>
                                            <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {new Date(gen.created_at).toLocaleTimeString('id-ID')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card Feed (< md) */}
                        <div className="md:hidden divide-y divide-slate-100">
                            {recent_generations.map((gen) => (
                                <div key={gen.id} className="p-4 space-y-2.5 hover:bg-slate-50/75 transition-colors">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <span className="font-semibold text-slate-900 text-xs block break-words">
                                                {gen.user?.name || 'Merchant'}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-mono block break-all">
                                                {gen.reference_id}
                                            </span>
                                        </div>
                                        <Badge
                                            variant={
                                                gen.status === 'paid'
                                                    ? 'success'
                                                    : gen.status === 'pending'
                                                    ? 'warning'
                                                    : 'neutral'
                                            }
                                            size="sm"
                                        >
                                            {gen.status}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100/80">
                                        <div>
                                            <span className="text-[10px] text-slate-400 block">Nominal Transaksi</span>
                                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                                                Rp {(gen.final_amount ?? gen.amount ?? 0).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] text-slate-400 block">Fee Platform</span>
                                            <span className="font-mono text-emerald-600 font-semibold tabular-nums text-[11px]">
                                                + Rp {(gen.fee_charged ?? 0).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                                        <span className="font-mono truncate max-w-[180px]">
                                            QRIS: {gen.customer_qris?.qris_code || 'Auto-Rotate'}
                                        </span>
                                        <span className="shrink-0">
                                            {new Date(gen.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </Card>
        </AdminLayout>
    );
}
