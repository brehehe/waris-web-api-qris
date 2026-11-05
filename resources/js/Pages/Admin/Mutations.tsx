import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    BellRing,
    Search,
    CheckCircle2,
    Clock,
    AlertCircle,
    Smartphone,
    CreditCard,
    Building2,
    Calendar,
} from 'lucide-react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';

interface MutationItem {
    id: string;
    bank_name: string;
    amount: number;
    sender_name?: string;
    raw_text: string;
    match_status: 'matched' | 'unmatched' | 'ignored';
    captured_at: string;
    device?: {
        id: string;
        device_name: string;
        device_model?: string;
        is_online: boolean;
        user?: {
            id: string;
            name: string;
            email: string;
        };
    };
    matched_generation?: {
        id: string;
        reference_id: string;
        amount: number;
        status: string;
    };
}

interface PageProps {
    mutations: {
        data: MutationItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    metrics: {
        total_mutations: number;
        matched_count: number;
        total_amount_in: number;
        today_count: number;
    };
    filters: {
        bank?: string;
        status?: string;
        search?: string;
    };
}

export default function Mutations({ mutations, metrics, filters }: PageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [bankFilter, setBankFilter] = useState(filters.bank || 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/mutations', {
            search: search || undefined,
            bank: bankFilter !== 'all' ? bankFilter : undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
        }, { preserveState: true });
    };

    const matchBadge = (st: string) => {
        switch (st) {
            case 'matched':
                return <Badge variant="success" size="sm" dot>Terekonsiliasi</Badge>;
            case 'unmatched':
                return <Badge variant="warning" size="sm" dot>Belum Cocok</Badge>;
            case 'ignored':
                return <Badge variant="neutral" size="sm">Diabaikan</Badge>;
            default:
                return <Badge variant="neutral" size="sm">{st}</Badge>;
        }
    };

    return (
        <AdminLayout
            title="Mutasi Masuk Platform"
            subtitle="Pusat rekonsiliasi notifikasi dana masuk dari seluruh HP Pendamping kasir"
        >
            <Head title="Mutasi Masuk Platform - Admin" />

            <div className="space-y-6">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Mutasi Masuk</div>
                        <div className="text-2xl font-display font-bold text-slate-900 mt-1">
                            {metrics.total_mutations.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Ditangkap oleh HP Pendamping</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Terekonsiliasi Sukses</div>
                        <div className="text-2xl font-display font-bold text-emerald-600 mt-1">
                            {metrics.matched_count.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Otomatis mencocokkan tagihan</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-violet-600 uppercase tracking-wider">Total Dana Masuk</div>
                        <div className="text-2xl font-display font-bold text-violet-700 mt-1 font-mono">
                            Rp {metrics.total_amount_in.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Volume transfer berhasil</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-amber-600 uppercase tracking-wider">Mutasi Hari Ini</div>
                        <div className="text-2xl font-display font-bold text-amber-600 mt-1">
                            {metrics.today_count.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Sejak 00:00 WIB</div>
                    </Card>
                </div>

                {/* Filter and Search Bar */}
                <Card className="p-4 bg-white border-slate-200 shadow-xs">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                        <div className="flex-1 relative">
                            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari nama pengirim, teks notifikasi, atau merchant..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <select
                                value={bankFilter}
                                onChange={(e) => setBankFilter(e.target.value)}
                                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            >
                                <option value="all">Semua Bank / E-Wallet</option>
                                <option value="BCA">BCA</option>
                                <option value="MANDIRI">Mandiri</option>
                                <option value="BRI">BRI</option>
                                <option value="BNI">BNI</option>
                                <option value="GOPAY">GoPay</option>
                                <option value="OVO">OVO</option>
                                <option value="DANA">DANA</option>
                                <option value="SHOPEEPAY">ShopeePay</option>
                            </select>

                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            >
                                <option value="all">Semua Status</option>
                                <option value="matched">Terekonsiliasi</option>
                                <option value="unmatched">Belum Cocok</option>
                                <option value="ignored">Diabaikan</option>
                            </select>

                            <Button type="submit" variant="secondary" size="sm">
                                Terapkan
                            </Button>
                        </div>
                    </form>
                </Card>

                {/* Data Table */}
                <Card className="overflow-hidden bg-white border-slate-200 shadow-xs">
                    {/* Desktop Table (>= md) */}
                    <div className="hidden md:block overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[980px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Bank / E-Wallet</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Nominal Masuk</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[180px]">Pengirim / Notifikasi</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[140px]">Status Rekonsiliasi</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">HP Pendamping & Merchant</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Waktu Tangkap</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {mutations.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                                            Belum ada log mutasi masuk yang tercatat.
                                        </td>
                                    </tr>
                                ) : (
                                    mutations.data.map((m) => (
                                        <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="font-mono font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200">
                                                    {m.bank_name}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                                                +Rp {Number(m.amount).toLocaleString('id-ID')}
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <span className="font-semibold text-slate-900 block break-words">
                                                    {m.sender_name || 'Transfer Masuk'}
                                                </span>
                                                <span className="text-[11px] text-slate-500 line-clamp-1 break-words">
                                                    {m.raw_text}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {matchBadge(m.match_status)}
                                                {m.matched_generation && (
                                                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                                                        Ref: {m.matched_generation.reference_id}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-1.5 font-medium text-slate-900">
                                                    <Smartphone className="size-3 text-slate-400 shrink-0" />
                                                    <span>{m.device?.device_name || 'Kasir'}</span>
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    Merchant: {m.device?.user?.name || '-'}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                                                <div>
                                                    {new Date(m.captured_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {new Date(m.captured_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card List (< md) */}
                    <div className="md:hidden divide-y divide-slate-100">
                        {mutations.data.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                                Belum ada log mutasi masuk yang tercatat.
                            </div>
                        ) : (
                            mutations.data.map((m) => (
                                <div key={m.id} className="p-4 space-y-2.5 hover:bg-slate-50/75 transition-colors">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200 text-xs">
                                                {m.bank_name}
                                            </span>
                                            <span className="font-mono font-bold text-emerald-700 text-sm tabular-nums">
                                                +Rp {Number(m.amount).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                        <div>
                                            {matchBadge(m.match_status)}
                                        </div>
                                    </div>

                                    <div>
                                        <span className="font-semibold text-slate-900 text-xs block break-words">
                                            {m.sender_name || 'Transfer Masuk'}
                                        </span>
                                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 break-words">
                                            {m.raw_text}
                                        </p>
                                    </div>

                                    {m.matched_generation && (
                                        <div className="text-[10px] text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100 font-mono">
                                            Cocok dengan QRIS: {m.matched_generation.reference_id}
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                                        <div className="flex items-center gap-1 truncate max-w-[190px]">
                                            <Smartphone className="size-3 text-slate-400 shrink-0" />
                                            <span className="truncate">{m.device?.device_name || 'Kasir'} ({m.device?.user?.name || '-'})</span>
                                        </div>
                                        <span className="shrink-0">
                                            {new Date(m.captured_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · {new Date(m.captured_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>
        </AdminLayout>
    );
}

