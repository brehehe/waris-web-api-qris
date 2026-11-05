import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Layers,
    DollarSign,
    Zap,
    TrendingDown,
    Sliders,
    Users,
    ArrowRight,
    CheckCircle2,
    ShieldCheck,
    Coins,
} from 'lucide-react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';

interface PageProps {
    default_fee: number;
    total_generations: number;
    total_revenue: number;
    total_merchants: number;
    custom_fee_merchants_count: number;
}

export default function Pricing({
    default_fee,
    total_generations,
    total_revenue,
    total_merchants,
    custom_fee_merchants_count,
}: PageProps) {
    const [calcAmount, setCalcAmount] = useState('250000');
    const [calcTxCount, setCalcTxCount] = useState('1000');

    const amount = Number(calcAmount) || 0;
    const count = Number(calcTxCount) || 0;

    const bankMdrFee = Math.round(amount * 0.007 * count);
    const warisFlatFee = default_fee * count;
    const savings = Math.max(0, bankMdrFee - warisFlatFee);

    return (
        <AdminLayout
            title="Biaya & Cara Kerja Platform"
            subtitle="Struktur tarif flat-fee ekonomis dan mekanisme operasional ekosistem WARIS"
        >
            <Head title="Biaya & Cara Kerja - Admin" />

            <div className="space-y-6">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tarif Flat Default</div>
                        <div className="text-2xl font-display font-bold text-violet-700 mt-1 font-mono">
                            Rp {default_fee.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Per generate QRIS dinamis</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Total Pendapatan Fee</div>
                        <div className="text-2xl font-display font-bold text-emerald-600 mt-1 font-mono">
                            Rp {total_revenue.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Dari {total_generations} transaksi</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Merchant</div>
                        <div className="text-2xl font-display font-bold text-slate-900 mt-1">
                            {total_merchants.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Terdaftar aktif</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-amber-600 uppercase tracking-wider">Tarif Khusus Custom</div>
                        <div className="text-2xl font-display font-bold text-amber-600 mt-1">
                            {custom_fee_merchants_count}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Merchant enterprise</div>
                    </Card>
                </div>

                {/* Economic Comparison Simulator */}
                <Card className="p-6 bg-white border-slate-200 shadow-xs space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div>
                            <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                                <TrendingDown className="size-5 text-emerald-600" />
                                <span>Simulasi Keunggulan Flat-Fee vs Bank MDR 0.7%</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Bukti nilai tambah platform WARIS yang menghemat jutaan rupiah bagi merchant
                            </p>
                        </div>

                        <div className="flex gap-2">
                            <Link href="/admin/settings">
                                <Button variant="secondary" size="sm" leftIcon={<Sliders className="size-3.5" />}>
                                    Ubah Default Fee
                                </Button>
                            </Link>
                            <Link href="/admin/merchants">
                                <Button variant="primary" size="sm" leftIcon={<Users className="size-3.5" />}>
                                    Atur Custom Fee Merchant
                                </Button>
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Rata-rata Nominal Transaksi (Rp)
                                </label>
                                <input
                                    type="number"
                                    value={calcAmount}
                                    onChange={(e) => setCalcAmount(e.target.value)}
                                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Volume Transaksi per Bulan
                                </label>
                                <input
                                    type="number"
                                    value={calcTxCount}
                                    onChange={(e) => setCalcTxCount(e.target.value)}
                                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                                />
                            </div>
                        </div>

                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">Biaya Standar Bank / Payment Gateway (MDR 0.7%):</span>
                                <span className="font-mono font-bold text-rose-600">
                                    Rp {bankMdrFee.toLocaleString('id-ID')}
                                </span>
                            </div>

                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">Biaya Platform WARIS (Flat Rp {default_fee}):</span>
                                <span className="font-mono font-bold text-emerald-600">
                                    Rp {warisFlatFee.toLocaleString('id-ID')}
                                </span>
                            </div>

                            <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                                <div>
                                    <div className="text-xs font-bold text-slate-900">Total Penghematan Merchant:</div>
                                    <div className="text-[10px] text-slate-400">Merchant untung lebih besar tanpa potongan %</div>
                                </div>
                                <div className="text-xl font-mono font-bold text-emerald-600">
                                    Rp {savings.toLocaleString('id-ID')}
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>

                {/* 3 Pillars of WARIS Architecture */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-5 bg-white border-slate-200 shadow-xs space-y-3">
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
                            1
                        </div>
                        <h4 className="font-display font-bold text-slate-900 text-sm">
                            EMVCo Dynamic Tag 54
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Mengubah payload QRIS statis kasir toko menjadi QRIS dinamis dengan tag nominal Tag 54 dan kode unik unik untuk setiap invoice.
                        </p>
                    </Card>

                    <Card className="p-5 bg-white border-slate-200 shadow-xs space-y-3">
                        <div className="size-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                            2
                        </div>
                        <h4 className="font-display font-bold text-slate-900 text-sm">
                            HP Pendamping Kasir
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Aplikasi HP Android kasir yang memantau notifikasi push SMS/notifikasi bank BCA, Mandiri, BRI, GoPay secara instan tanpa jeda.
                        </p>
                    </Card>

                    <Card className="p-5 bg-white border-slate-200 shadow-xs space-y-3">
                        <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                            3
                        </div>
                        <h4 className="font-display font-bold text-slate-900 text-sm">
                            Auto Rekonsiliasi & Webhook
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Dana masuk dicocokkan dengan kode unik transaksi dalam &lt; 45 ms, saldo merchant dipotong fee flat Rp 100, dan webhook langsung dikirim ke sistem merchant.
                        </p>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}

