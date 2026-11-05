import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import {
    ArrowLeftRight,
    Search,
    QrCode,
    Eye,
    CheckCircle2,
    Clock,
    TrendingUp,
    Filter,
    Download,
    RefreshCw,
    Send
} from 'lucide-react';

interface TransactionItem {
    id: string;
    reference_id: string;
    amount: number;
    fee_charged: number;
    dynamic_payload: string;
    qr_image_path: string;
    status: 'pending' | 'paid' | 'expired';
    paid_at: string | null;
    created_at: string;
    customer_qris?: {
        qris_code: string;
        label: string;
    } | null;
}

interface Props {
    transactions: {
        data: TransactionItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    filters: {
        search?: string;
        status?: string;
    };
    metrics: {
        total_volume: number;
        today_volume: number;
        paid_count: number;
        pending_count: number;
        total_count: number;
    };
}

export default function Transactions({
    transactions = { data: [], current_page: 1, last_page: 1, total: 0, links: [] },
    filters = {},
    metrics = { total_volume: 0, today_volume: 0, paid_count: 0, pending_count: 0, total_count: 0 },
}: Props) {
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/dashboard/transactions', {
            search: searchQuery,
            status: filters.status || 'all',
        }, { preserveState: true });
    };

    const handleStatusFilter = (st: string) => {
        router.get('/dashboard/transactions', {
            search: searchQuery,
            status: st,
        }, { preserveState: true });
    };

    // Auto-poll when there are pending transactions
    useEffect(() => {
        if (metrics.pending_count <= 0) return;

        const interval = setInterval(() => {
            router.reload({
                only: ['transactions', 'metrics'],
            });
        }, 4000);

        return () => clearInterval(interval);
    }, [metrics.pending_count]);

    // Keep selected transaction synced
    useEffect(() => {
        if (!selectedTx) return;
        const updated = transactions.data.find((t) => t.id === selectedTx.id);
        if (updated && updated.status !== selectedTx.status) {
            setSelectedTx(updated);
        }
    }, [transactions.data, selectedTx]);

    // Manual Status Update Handler
    const handleUpdateStatus = (txId: string, newStatus: 'paid' | 'pending' | 'expired') => {
        const confirmMsg = newStatus === 'paid'
            ? 'Konfirmasi transaksi ini sebagai LUNAS secara manual? Webhook sukses akan langsung dikirimkan ke server webhook Anda.'
            : newStatus === 'expired'
            ? 'Tandai transaksi ini sebagai KEDALUWARSA / BATAL?'
            : 'Kembalikan transaksi ke status MENUNGGU?';

        if (window.confirm(confirmMsg)) {
            router.patch(`/dashboard/transactions/${txId}/status`, {
                status: newStatus,
            }, {
                preserveScroll: true,
            });
        }
    };

    const [isResendingWebhook, setIsResendingWebhook] = useState(false);
    const handleResendWebhook = (txId: string) => {
        setIsResendingWebhook(true);
        router.post(`/dashboard/transactions/${txId}/resend-webhook`, {}, {
            preserveScroll: true,
            onFinish: () => setIsResendingWebhook(false),
        });
    };

    return (
        <AppLayout
            title="Daftar Transaksi QRIS Dinamis"
            subtitle="Pantau seluruh riwayat transaksi generate QRIS dan status pembayaran secara real-time"
        >
            <Head title="Riwayat Transaksi - WARIS" />

            <div className="space-y-6">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Volume Sukses
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-emerald-700">
                            Rp {metrics.total_volume.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                            Hari ini: Rp {metrics.today_volume.toLocaleString('id-ID')}
                        </span>
                    </Card>

                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Transaksi Lunas
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-slate-900">
                            {metrics.paid_count}
                        </div>
                        <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
                            Terverifikasi Otomatis
                        </span>
                    </Card>

                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Menunggu Pembayaran
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-amber-700">
                            {metrics.pending_count}
                        </div>
                        <span className="text-[10px] text-amber-600 font-semibold mt-1 block">
                            Pending QR Active
                        </span>
                    </Card>

                    <Card className="p-4 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Generate
                        </span>
                        <div className="mt-1 text-xl font-extrabold font-mono text-violet-700">
                            {metrics.total_count}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                            Semua Tiket
                        </span>
                    </Card>
                </div>

                {/* Filter & Search Bar */}
                <Card className="p-4 bg-white border border-slate-200 shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        {/* Status Filter Tabs */}
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs overflow-x-auto">
                            {[
                                { id: 'all', label: 'Semua' },
                                { id: 'paid', label: 'Lunas' },
                                { id: 'pending', label: 'Menunggu' },
                                { id: 'expired', label: 'Kedaluwarsa' },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleStatusFilter(tab.id)}
                                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
                                        (filters.status || 'all') === tab.id
                                            ? 'bg-white text-violet-700 shadow-2xs font-bold'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Search Input & Refresh Button */}
                        <div className="flex items-center gap-2">
                            <form onSubmit={handleSearch} className="flex items-center gap-2">
                                <Input
                                    placeholder="Cari No. Referensi..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full sm:w-60 font-mono text-xs"
                                />
                                <Button type="submit" variant="secondary" size="md">
                                    <Search className="size-3.5" />
                                </Button>
                            </form>
                            <Button
                                type="button"
                                variant="secondary"
                                size="md"
                                onClick={() => router.reload({ only: ['transactions', 'metrics'] })}
                                title="Segarkan Data Transaksi"
                            >
                                <RefreshCw className="size-3.5" />
                            </Button>
                        </div>
                    </div>
                </Card>

                {/* Transactions Table */}
                <Card className="p-0 bg-white border border-slate-200 shadow-xs overflow-hidden">
                    {transactions.data.length === 0 ? (
                        <div className="p-12 text-center text-xs text-slate-400 space-y-2">
                            <ArrowLeftRight className="size-10 mx-auto text-slate-300 stroke-1" />
                            <p>Tidak ada transaksi yang cocok dengan pencarian.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-left text-xs border-collapse min-w-[940px]">
                                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                    <tr>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[160px]">No. Referensi</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[130px]">Nominal</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Biaya Flat</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Status</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[130px]">Waktu Dibuat</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[130px]">Waktu Lunas</th>
                                        <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap min-w-[90px]">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {transactions.data.map((tx) => (
                                        <tr key={tx.id} className="hover:bg-slate-50/75 transition-colors">
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <span className="font-mono font-bold text-slate-900 block break-all">
                                                    {tx.reference_id}
                                                </span>
                                                {tx.customer_qris && (
                                                    <span className="text-[10px] text-slate-400 block font-mono break-words">
                                                        {tx.customer_qris.label}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                Rp {Number(tx.amount).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-slate-500 tabular-nums text-[11px] whitespace-normal break-words [overflow-wrap:anywhere]">
                                                Rp {Number(tx.fee_charged).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {tx.status === 'paid' ? (
                                                    <Badge variant="success" size="sm" dot>
                                                        Lunas
                                                    </Badge>
                                                ) : tx.status === 'pending' ? (
                                                    <Badge variant="warning" size="sm" dot>
                                                        Menunggu
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="neutral" size="sm">
                                                        Kedaluwarsa
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                                                {new Date(tx.created_at).toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                                                {tx.paid_at ? (
                                                    new Date(tx.paid_at).toLocaleString('id-ID', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })
                                                ) : (
                                                    <span className="text-slate-300">-</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        leftIcon={<Eye className="size-3.5" />}
                                                        onClick={() => setSelectedTx(tx)}
                                                        className="text-xs h-7 px-2"
                                                    >
                                                        Detail
                                                    </Button>
                                                    {tx.status === 'pending' && (
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            leftIcon={<CheckCircle2 className="size-3.5" />}
                                                            onClick={() => handleUpdateStatus(tx.id, 'paid')}
                                                            className="text-xs h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                            title="Tandai Lunas Manual"
                                                        >
                                                            Lunas
                                                        </Button>
                                                    )}
                                                    {tx.status === 'paid' && (
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            leftIcon={<Send className="size-3" />}
                                                            onClick={() => handleResendWebhook(tx.id)}
                                                            className="text-[11px] h-7 px-2 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200"
                                                            title="Kirim ulang callback webhook"
                                                        >
                                                            Webhook
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal: Detail Transaksi QRIS */}
            <Modal
                isOpen={!!selectedTx}
                onClose={() => setSelectedTx(null)}
                title={`Detail Transaksi #${selectedTx?.reference_id}`}
                maxWidth="sm"
            >
                {selectedTx && (
                    <div className="space-y-4">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
                            <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                                <img
                                    src={selectedTx.qr_image_path || (selectedTx.dynamic_payload ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedTx.dynamic_payload)}` : '')}
                                    alt="QRIS Barcode"
                                    className="size-44 object-contain"
                                    onError={(e) => {
                                        if (selectedTx.dynamic_payload) {
                                            const fallback = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedTx.dynamic_payload)}`;
                                            if (e.currentTarget.src !== fallback) {
                                                e.currentTarget.src = fallback;
                                            }
                                        }
                                    }}
                                />
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono mt-2 block">
                                EMVCo Dynamic Tag 54 Terkunci
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Nominal:</span>
                                <span className="font-mono font-bold text-slate-900 text-sm">
                                    Rp {Number(selectedTx.amount).toLocaleString('id-ID')}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Status:</span>
                                <Badge variant={selectedTx.status === 'paid' ? 'success' : 'warning'} size="sm">
                                    {selectedTx.status === 'paid' ? 'Lunas' : 'Menunggu Bayar'}
                                </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Waktu Dibuat:</span>
                                <span className="font-mono text-slate-700">
                                    {new Date(selectedTx.created_at).toLocaleString('id-ID')}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <div className="flex items-center gap-1.5">
                                {selectedTx.status === 'pending' && (
                                    <>
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 px-2.5"
                                            leftIcon={<CheckCircle2 className="size-3.5" />}
                                            onClick={() => handleUpdateStatus(selectedTx.id, 'paid')}
                                        >
                                            Tandai Lunas
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            className="text-xs h-8 px-2.5 text-rose-600 hover:bg-rose-50 border-rose-200"
                                            onClick={() => handleUpdateStatus(selectedTx.id, 'expired')}
                                        >
                                            Batalkan
                                        </Button>
                                    </>
                                )}
                                {selectedTx.status === 'paid' && (
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                                            <CheckCircle2 className="size-3.5" />
                                            Terverifikasi Lunas
                                        </span>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            isLoading={isResendingWebhook}
                                            className="text-xs h-8 px-2.5 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200"
                                            leftIcon={<Send className="size-3.5" />}
                                            onClick={() => handleResendWebhook(selectedTx.id)}
                                            title="Kirim ulang callback webhook ke server Anda"
                                        >
                                            Kirim Ulang Webhook
                                        </Button>
                                    </div>
                                )}
                            </div>
                            <Button variant="secondary" size="md" onClick={() => setSelectedTx(null)}>
                                Tutup
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}

