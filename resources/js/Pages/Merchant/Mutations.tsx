import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import {
    BellRing,
    Smartphone,
    CheckCircle2,
    Clock,
    Search,
    AlertCircle,
    Eye,
    ArrowDownLeft,
    RefreshCw
} from 'lucide-react';

interface MutationItem {
    id: string;
    package_name: string;
    bank_name: string;
    amount: number;
    sender_info: string | null;
    raw_text: string;
    match_status: 'matched' | 'unmatched';
    captured_at: string;
    device?: {
        id: string;
        device_name: string;
        device_model: string | null;
    } | null;
    matched_generation?: {
        id: string;
        reference_id: string;
        amount: number;
        status: string;
    } | null;
}

interface Props {
    mutations: {
        data: MutationItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    filters: {
        bank?: string;
        status?: string;
    };
    metrics: {
        total_mutations: number;
        matched_count: number;
        total_amount_in: number;
        today_count: number;
    };
}

export default function MutationsIndex({
    mutations = { data: [], current_page: 1, last_page: 1, total: 0 },
    filters = {},
    metrics = { total_mutations: 0, matched_count: 0, total_amount_in: 0, today_count: 0 },
}: Props) {
    const [selectedMutation, setSelectedMutation] = useState<MutationItem | null>(null);

    const handleFilterBank = (b: string) => {
        router.get('/dashboard/mutations', {
            bank: b,
            status: filters.status || 'all',
        }, { preserveState: true });
    };

    const handleFilterStatus = (st: string) => {
        router.get('/dashboard/mutations', {
            bank: filters.bank || 'all',
            status: st,
        }, { preserveState: true });
    };

    const bankOptions = ['all', 'BCA', 'MANDIRI', 'BRI', 'BNI', 'GOPAY', 'OVO', 'DANA', 'SHOPEEPAY'];

    return (
        <AppLayout
            title="Mutasi Masuk HP Pendamping"
            subtitle="Notifikasi dana masuk dari aplikasi perbankan & e-wallet yang dibaca dan dilaporkan oleh HP Android kasir Anda"
            headerAction={
                <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<RefreshCw className="size-3.5" />}
                    onClick={() => router.reload()}
                >
                    Segarkan
                </Button>
            }
        >
            <Head title="Mutasi Masuk - WARIS" />

            <div className="space-y-6">
                {/* Metric Summary */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Dana Masuk
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-emerald-700">
                            Rp {metrics.total_amount_in.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
                            Tercocokkan Otomatis
                        </span>
                    </Card>

                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Mutasi Berhasil Cocok
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-slate-900">
                            {metrics.matched_count}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                            Matched to QRIS / Topup
                        </span>
                    </Card>

                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Notifikasi Hari Ini
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-violet-700">
                            {metrics.today_count}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                            Dari Semua HP Pendamping
                        </span>
                    </Card>

                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Notifikasi Masuk
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-slate-900">
                            {metrics.total_mutations}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                            Log Telemetri
                        </span>
                    </Card>
                </div>

                {/* Filters */}
                <Card className="p-4 bg-white border border-slate-200 shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        {/* Status Filter */}
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                            {[
                                { id: 'all', label: 'Semua Status' },
                                { id: 'matched', label: 'Tercocokkan' },
                                { id: 'unmatched', label: 'Belum Cocok' },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleFilterStatus(tab.id)}
                                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                                        (filters.status || 'all') === tab.id
                                            ? 'bg-white text-violet-700 shadow-2xs font-bold'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Bank Filter Chips */}
                        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5">
                            {bankOptions.map((b) => (
                                <button
                                    key={b}
                                    type="button"
                                    onClick={() => handleFilterBank(b)}
                                    className={`px-2.5 py-1 rounded-lg border font-mono font-semibold transition-colors shrink-0 ${
                                        (filters.bank || 'all') === b
                                            ? 'bg-violet-600 text-white border-violet-600'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {b.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>
                </Card>

                {/* Mutations Table */}
                <Card className="p-0 bg-white border border-slate-200 shadow-xs overflow-hidden">
                    {mutations.data.length === 0 ? (
                        <div className="p-12 text-center text-xs text-slate-400 space-y-2">
                            <BellRing className="size-10 mx-auto text-slate-300 stroke-1" />
                            <p>Belum ada notifikasi mutasi masuk yang tercatat.</p>
                            <p className="text-[11px] text-slate-400">
                                Pastikan HP Pendamping aktif dan izin akses notifikasi diberikan.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-left text-xs border-collapse min-w-[960px]">
                                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                    <tr>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Bank / E-Wallet</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Nominal Masuk</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[170px]">Pengirim / Keterangan</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Status Rekonsiliasi</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">HP Pendamping</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Waktu Tangkap</th>
                                        <th className="py-2.5 px-4 font-semibold text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[80px]">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {mutations.data.map((m) => (
                                        <tr key={m.id} className="hover:bg-slate-50/75 transition-colors">
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <span className="font-mono font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200">
                                                    {m.bank_name}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-mono font-bold text-emerald-700 tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                +Rp {Number(m.amount).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <span className="font-semibold text-slate-900 block break-words">
                                                    {m.sender_info || 'Transfer Masuk'}
                                                </span>
                                                <span className="text-[10px] text-slate-400 block break-words [overflow-wrap:anywhere] mt-0.5">
                                                    {m.raw_text}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {m.match_status === 'matched' ? (
                                                    <Badge variant="success" size="sm" dot>
                                                        Tercocokkan
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="neutral" size="sm">
                                                        Belum Cocok
                                                    </Badge>
                                                )}
                                                {m.matched_generation && (
                                                    <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                                                        #{m.matched_generation.reference_id}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                                                {m.device?.device_name || 'HP Kasir'}
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                                                {new Date(m.captured_at).toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    second: '2-digit',
                                                })}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    leftIcon={<Eye className="size-3.5" />}
                                                    onClick={() => setSelectedMutation(m)}
                                                >
                                                    Detail
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal: Detail Notifikasi Mutasi Masuk */}
            <Modal
                isOpen={!!selectedMutation}
                onClose={() => setSelectedMutation(null)}
                title="Rincian Mutasi Masuk"
                maxWidth="sm"
            >
                {selectedMutation && (
                    <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Bank / Channel:</span>
                                <span className="font-mono font-bold text-violet-700">
                                    {selectedMutation.bank_name}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Nominal Transfer:</span>
                                <span className="font-mono font-bold text-emerald-700 text-sm">
                                    +Rp {Number(selectedMutation.amount).toLocaleString('id-ID')}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Status Pencocokan:</span>
                                <Badge variant={selectedMutation.match_status === 'matched' ? 'success' : 'neutral'} size="sm">
                                    {selectedMutation.match_status.toUpperCase()}
                                </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">HP Pendamping:</span>
                                <span className="font-mono text-slate-700">
                                    {selectedMutation.device?.device_name || 'HP Kasir'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Waktu Ditangkap:</span>
                                <span className="font-mono text-slate-700">
                                    {new Date(selectedMutation.captured_at).toLocaleString('id-ID')}
                                </span>
                            </div>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                                Isi Notifikasi Asli (Raw Notification):
                            </span>
                            <div className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] leading-relaxed break-all">
                                {selectedMutation.raw_text}
                            </div>
                        </div>

                        <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                            <Button variant="secondary" size="md" onClick={() => setSelectedMutation(null)}>
                                Tutup
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}

