import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import {
    Wallet,
    QrCode,
    Smartphone,
    TrendingUp,
    ArrowUpRight,
    ArrowDownLeft,
    Plus
} from 'lucide-react';

interface Stats {
    balance: number;
    active_fee: number;
    today_generations: number;
    today_paid: number;
    today_fees: number;
    active_qris_count: number;
    online_devices: number;
    total_devices: number;
}

interface TransactionItem {
    id: string;
    reference_id: string;
    amount: number;
    final_amount: number;
    unique_code: number;
    status: 'pending' | 'paid' | 'expired' | 'failed';
    fee_charged: number;
    created_at: string;
    paid_at: string | null;
    customer_qris?: {
        id: string;
        qris_code: string;
        label: string;
    };
}

interface MutationItem {
    id: string;
    type: 'credit' | 'debit';
    amount: number;
    balance_before: number;
    balance_after: number;
    description: string;
    created_at: string;
}

interface Props {
    stats?: Stats;
    recentTransactions?: TransactionItem[];
    recentMutations?: MutationItem[];
    recent_transactions?: TransactionItem[];
    recent_mutations?: MutationItem[];
}

export default function Dashboard(props: Props) {
    const stats: Stats = props.stats || {
        balance: 0,
        active_fee: 100,
        today_generations: 0,
        today_paid: 0,
        today_fees: 0,
        active_qris_count: 0,
        online_devices: 0,
        total_devices: 0,
    };
    const recentTransactions = props.recentTransactions || props.recent_transactions || [];
    const recentMutations = props.recentMutations || props.recent_mutations || [];

    const statusBadges = {
        paid: { variant: 'success' as const, label: 'Lunas (Paid)' },
        pending: { variant: 'warning' as const, label: 'Menunggu Bayar' },
        expired: { variant: 'neutral' as const, label: 'Kedaluwarsa' },
        failed: { variant: 'danger' as const, label: 'Gagal' },
    };

    return (
        <AppLayout
            title="Ikhtisar Gateway"
            subtitle="Ringkasan transaksi QRIS dinamis dan kesehatan perangkat Android listener hari ini"
            headerAction={
                <div className="flex items-center gap-2">
                    <Link href="/dashboard/billing">
                        <Button variant="primary" size="sm" leftIcon={<Plus className="size-4" />}>
                            Topup Saldo
                        </Button>
                    </Link>
                    <Link href="/dashboard/qris">
                        <Button variant="secondary" size="sm" leftIcon={<QrCode className="size-4" />}>
                            Tambah QRIS
                        </Button>
                    </Link>
                </div>
            }
        >
            <Head title="Dashboard Merchant - WARIS" />

            {/* Overview Stats Grid (Matching Enterprise Admin Style) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Balance Card */}
                <Card className="p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Saldo Deposit Wallet
                            </span>
                            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                                Rp {Number(stats.balance || 0).toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80">
                            <Wallet className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <span>Tarif Aktif:</span>
                        <span className="font-semibold text-slate-700 tabular-nums">
                            Rp {Number(stats.active_fee || 0).toLocaleString('id-ID')} / gen
                        </span>
                    </div>
                </Card>

                {/* Today Generations */}
                <Card className="p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Generate Hari Ini
                            </span>
                            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                                {Number(stats.today_generations || 0).toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div className="size-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center border border-sky-200/80">
                            <QrCode className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <span>Biaya Potong:</span>
                        <span className="font-semibold text-rose-600 tabular-nums">
                            - Rp {Number(stats.today_fees || 0).toLocaleString('id-ID')}
                        </span>
                    </div>
                </Card>

                {/* Today Paid Success */}
                <Card className="p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Pembayaran Sukses
                            </span>
                            <div className="mt-2 text-2xl font-bold font-mono text-emerald-600 tabular-nums">
                                {Number(stats.today_paid || 0).toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80">
                            <TrendingUp className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <span>Tingkat Konversi:</span>
                        <span className="font-semibold text-emerald-700">
                            {stats.today_generations > 0
                                ? `${Math.round((stats.today_paid / stats.today_generations) * 100)}%`
                                : '0%'}
                        </span>
                    </div>
                </Card>

                {/* Android Listener Status */}
                <Card className="p-5 bg-white border border-slate-200 shadow-xs relative overflow-hidden">
                    <div className="flex items-start justify-between">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Android Listeners
                            </span>
                            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 flex items-center gap-2 tabular-nums">
                                <span>{stats.online_devices}</span>
                                <span className="text-xs text-slate-500 font-normal">/ {stats.total_devices} Online</span>
                            </div>
                        </div>
                        <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80">
                            <Smartphone className="size-5" />
                        </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <span>Status Jaringan:</span>
                        <Badge variant={stats.online_devices > 0 ? 'success' : 'danger'} size="sm" dot>
                            {stats.online_devices > 0 ? 'Tersambung' : 'Semua Offline'}
                        </Badge>
                    </div>
                </Card>
            </div>

            {/* Main Content: Recent QRIS Generations & Mutations */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Dynamic QRIS Transactions */}
                <div className="lg:col-span-2 space-y-4">
                    <Card className="p-0 overflow-hidden bg-white border border-slate-200 shadow-xs">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    Transaksi QRIS Dinamis Terbaru
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Daftar transaksi real-time yang sedang berlangsung
                                </p>
                            </div>
                            <Badge variant="purple" size="sm">
                                Auto Reconciled
                            </Badge>
                        </div>

                        {recentTransactions.length === 0 ? (
                            <div className="p-8 text-center text-xs text-slate-400">
                                Belum ada transaksi QRIS yang digenerate.
                            </div>
                        ) : (
                            <>
                                {/* Desktop Table View (>= md) */}
                                <div className="hidden md:block overflow-x-auto w-full">
                                    <table className="w-full text-left text-xs border-collapse min-w-[720px]">
                                        <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200">
                                            <tr>
                                                <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Reference ID</th>
                                                <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">QRIS Asal</th>
                                                <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Nominal</th>
                                                <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Status</th>
                                                <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[100px]">Waktu</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 text-slate-700">
                                            {recentTransactions.map((trx) => {
                                                const badgeInfo = statusBadges[trx.status] || {
                                                    variant: 'neutral' as const,
                                                    label: trx.status,
                                                };
                                                const amountVal = Number(trx.final_amount ?? trx.amount ?? 0);
                                                return (
                                                    <tr key={trx.id} className="hover:bg-slate-50/75 transition-colors">
                                                        <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                            {trx.reference_id}
                                                        </td>
                                                        <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                            <span className="font-semibold text-slate-800">
                                                                {trx.customer_qris?.qris_code || 'Auto-Rotate'}
                                                            </span>
                                                            <span className="block text-[10px] text-slate-400">
                                                                {trx.customer_qris?.label}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                            Rp {amountVal.toLocaleString('id-ID')}
                                                            {Boolean(trx.unique_code && trx.unique_code > 0) && (
                                                                <span className="text-[10px] text-amber-600 block">
                                                                    (Kode Unik: +{trx.unique_code})
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-3 px-4">
                                                            <Badge variant={badgeInfo.variant} size="sm">
                                                                {badgeInfo.label}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-normal break-words [overflow-wrap:anywhere]">
                                                            {new Date(trx.created_at).toLocaleTimeString('id-ID', {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                                second: '2-digit',
                                                            })}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Card Feed (< md) */}
                                <div className="md:hidden divide-y divide-slate-100">
                                    {recentTransactions.map((trx) => {
                                        const badgeInfo = statusBadges[trx.status] || {
                                            variant: 'neutral' as const,
                                            label: trx.status,
                                        };
                                        const amountVal = Number(trx.final_amount ?? trx.amount ?? 0);
                                        return (
                                            <div key={trx.id} className="p-4 space-y-2.5 hover:bg-slate-50/75 transition-colors">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <span className="font-semibold text-slate-900 text-xs block break-words">
                                                            {trx.customer_qris?.qris_code || 'Auto-Rotate'}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 font-mono block break-all">
                                                            {trx.reference_id}
                                                        </span>
                                                    </div>
                                                    <Badge variant={badgeInfo.variant} size="sm">
                                                        {badgeInfo.label}
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100/80">
                                                    <div>
                                                        <span className="text-[10px] text-slate-400 block">Nominal Tagihan</span>
                                                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                                                            Rp {amountVal.toLocaleString('id-ID')}
                                                        </span>
                                                        {Boolean(trx.unique_code && trx.unique_code > 0) && (
                                                            <span className="text-[10px] text-amber-600 block">
                                                                (+{trx.unique_code})
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-right text-[10px] text-slate-400">
                                                        <span>Waktu</span>
                                                        <span className="block font-mono text-slate-600">
                                                            {new Date(trx.created_at).toLocaleTimeString('id-ID', {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                                second: '2-digit',
                                                            })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </Card>
                </div>

                {/* Wallet Mutation Ledger Snapshot */}
                <div className="space-y-4">
                    <Card className="p-0 overflow-hidden bg-white border-slate-200 shadow-xs">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    Mutasi Saldo Terakhir
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Riwayat deposit & potongan flat
                                </p>
                            </div>
                            <Link
                                href="/dashboard/billing"
                                className="text-xs text-violet-600 hover:text-violet-700 transition-colors font-medium"
                            >
                                Semua →
                            </Link>
                        </div>

                        {recentMutations.length === 0 ? (
                            <div className="p-8 text-center text-xs text-slate-400">
                                Belum ada riwayat mutasi saldo.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {recentMutations.map((mut) => {
                                    const isCredit = mut.type === 'credit';
                                    const amountVal = Number(mut.amount || 0);
                                    const balanceAfterVal = Number(mut.balance_after || 0);
                                    return (
                                        <div key={mut.id} className="p-3.5 flex items-start gap-3 hover:bg-slate-50/75 transition-colors">
                                            <div
                                                className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                                                    isCredit
                                                        ? 'bg-emerald-50 text-emerald-600'
                                                        : 'bg-rose-50 text-rose-600'
                                                }`}
                                            >
                                                {isCredit ? (
                                                    <ArrowDownLeft className="size-4" />
                                                ) : (
                                                    <ArrowUpRight className="size-4" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-semibold text-slate-900 truncate">
                                                        {mut.description}
                                                    </span>
                                                    <span
                                                        className={`text-xs font-mono font-bold whitespace-normal break-words [overflow-wrap:anywhere] tabular-nums ${
                                                            isCredit ? 'text-emerald-600' : 'text-rose-600'
                                                        }`}
                                                    >
                                                        {isCredit ? '+' : '-'} Rp{' '}
                                                        {amountVal.toLocaleString('id-ID')}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                                                    <span>Sisa: Rp {balanceAfterVal.toLocaleString('id-ID')}</span>
                                                    <span>
                                                        {new Date(mut.created_at).toLocaleDateString('id-ID', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
