import React from 'react';
import { Head } from '@inertiajs/react';
import {
    BarChart3,
    TrendingUp,
    Wallet,
    DollarSign,
    Users,
    CreditCard,
    ArrowUpRight,
    CheckCircle2,
} from 'lucide-react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';

interface TopMerchant {
    id: string;
    name: string;
    email: string;
    total_generations: number;
    total_gmv: number | null;
    created_at: string;
}

interface BankItem {
    bank_name: string;
    count: number;
    total_amount: number;
}

interface DailyItem {
    date: string;
    total: number;
    gmv: number;
    fees: number;
}

interface PageProps {
    metrics: {
        total_gmv: number;
        total_fees_earned: number;
        total_generations: number;
        total_paid: number;
        success_rate: number;
        total_floating_balance: number;
    };
    top_merchants: TopMerchant[];
    bank_distribution: BankItem[];
    daily_volume: DailyItem[];
}

export default function Analytics({ metrics, top_merchants, bank_distribution, daily_volume }: PageProps) {
    const totalBankCount = bank_distribution.reduce((acc, curr) => acc + curr.count, 0);

    return (
        <AdminLayout
            title="Analitik Platform & Finansial"
            subtitle="Ringkasan perputaran GMV, efektivitas flat fee, dan tren transaksi"
        >
            <Head title="Analitik Platform - Admin" />

            <div className="space-y-6">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Gross Merchandise Value (GMV)</div>
                        <div className="text-2xl font-display font-bold text-slate-900 mt-1 font-mono">
                            Rp {metrics.total_gmv.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                            <TrendingUp className="size-3" />
                            <span>{metrics.total_paid} transaksi berhasil</span>
                        </div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-violet-600 uppercase tracking-wider">Total Pendapatan Fee Platform</div>
                        <div className="text-2xl font-display font-bold text-violet-700 mt-1 font-mono">
                            Rp {metrics.total_fees_earned.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Akumulasi flat Rp 100/trx</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tingkat Penyelesaian (Success Rate)</div>
                        <div className="text-2xl font-display font-bold text-slate-900 mt-1">
                            {metrics.success_rate}%
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                            {metrics.total_generations} total invoice dibuat
                        </div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-amber-600 uppercase tracking-wider">Saldo Mengambang Merchant</div>
                        <div className="text-2xl font-display font-bold text-amber-600 mt-1 font-mono">
                            Rp {metrics.total_floating_balance.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Deposit aktif di wallet</div>
                    </Card>
                </div>

                {/* 7-Day Performance Trend */}
                <Card className="p-5 bg-white border-slate-200 shadow-xs">
                    <h3 className="font-display font-bold text-slate-900 text-sm mb-1">
                        Aktivitas 7 Hari Terakhir
                    </h3>
                    <p className="text-xs text-slate-500 mb-5">
                        Volume transaksi GMV dan generasi tagihan harian
                    </p>

                    {daily_volume.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                            Belum ada aktivitas transaksi dalam 7 hari terakhir.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                            {daily_volume.map((item, idx) => (
                                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
                                    <div className="text-[11px] font-semibold text-slate-600 font-mono">
                                        {new Date(item.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                    </div>
                                    <div className="text-sm font-bold text-slate-900 font-mono mt-1">
                                        {item.total} Tagihan
                                    </div>
                                    <div className="text-[11px] font-semibold text-emerald-600 font-mono mt-0.5">
                                        Rp {Number(item.gmv).toLocaleString('id-ID')}
                                    </div>
                                    <div className="text-[10px] text-violet-600 font-mono mt-0.5">
                                        +Rp {Number(item.fees).toLocaleString('id-ID')} Fee
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* Two Column Layout: Top Merchants & Bank Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Top Merchants by Volume */}
                    <Card className="p-5 bg-white border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-sm">
                                    Top Merchant Berdasarkan GMV
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Merchant dengan perputaran dana tertinggi
                                </p>
                            </div>
                            <Users className="size-4 text-violet-600" />
                        </div>

                        {top_merchants.length === 0 ? (
                            <div className="py-8 text-center text-xs text-slate-400">
                                Belum ada data merchant.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {top_merchants.map((m, idx) => (
                                    <div key={m.id} className="py-3 flex items-center justify-between text-xs">
                                        <div className="flex items-center gap-2.5">
                                            <div className="size-6 rounded-full bg-slate-100 font-bold text-slate-700 flex items-center justify-center text-[10px]">
                                                {idx + 1}
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-900">{m.name}</div>
                                                <div className="text-[10px] text-slate-400">{m.email}</div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-mono font-bold text-slate-900">
                                                Rp {(m.total_gmv || 0).toLocaleString('id-ID')}
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                                {m.total_generations} transaksi
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    {/* Bank / E-Wallet Distribution */}
                    <Card className="p-5 bg-white border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-sm">
                                    Distribusi Bank & E-Wallet
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Kanal pembayaran yang ditangkap oleh HP Pendamping
                                </p>
                            </div>
                            <CreditCard className="size-4 text-emerald-600" />
                        </div>

                        {bank_distribution.length === 0 ? (
                            <div className="py-8 text-center text-xs text-slate-400">
                                Belum ada mutasi masuk yang terdeteksi.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {bank_distribution.map((b) => {
                                    const percentage = totalBankCount > 0 ? Math.round((b.count / totalBankCount) * 100) : 0;
                                    return (
                                        <div key={b.bank_name} className="space-y-1">
                                            <div className="flex justify-between text-xs font-semibold text-slate-700">
                                                <span className="font-mono">{b.bank_name}</span>
                                                <span className="font-mono text-slate-500">{b.count} mutasi ({percentage}%)</span>
                                            </div>
                                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                                <div
                                                    className="bg-violet-600 h-2 rounded-full transition-all duration-500"
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}

