import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import {
    BarChart3,
    TrendingUp,
    CheckCircle2,
    Wallet,
    Smartphone,
    Activity,
    Layers,
    ArrowUpRight,
    Sparkles
} from 'lucide-react';

interface Props {
    stats: {
        total_omset: number;
        month_omset: number;
        today_omset: number;
        total_paid: number;
        total_generated: number;
        conversion_rate: number;
        total_fees_paid: number;
    };
    bank_stats: Array<{
        bank_name: string;
        count: number;
        total: number;
    }>;
    daily_trend: Array<{
        date: string;
        amount: number;
    }>;
}

export default function Analytics({ stats, bank_stats = [], daily_trend = [] }: Props) {
    const maxAmount = Math.max(...daily_trend.map((d) => d.amount), 1);

    return (
        <AppLayout
            title="Analitik & Performa Transaksi"
            subtitle="Tinjau metrik pertumbuhan omset, rasio konversi pembayaran, dan distribusi metode bayar pelanggan"
        >
            <Head title="Analitik Pembayaran - WARIS" />

            <div className="space-y-6">
                {/* 4 Overview Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Omset Keseluruhan
                        </span>
                        <div className="mt-1.5 text-2xl font-black font-mono text-emerald-700">
                            Rp {stats.total_omset.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                            Bulan ini: Rp {stats.month_omset.toLocaleString('id-ID')}
                        </span>
                    </Card>

                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Rasio Sukses Bayar
                        </span>
                        <div className="mt-1.5 text-2xl font-black font-mono text-slate-900">
                            {stats.conversion_rate}%
                        </div>
                        <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
                            {stats.total_paid} lunas dari {stats.total_generated} tiket
                        </span>
                    </Card>

                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Omset Hari Ini
                        </span>
                        <div className="mt-1.5 text-2xl font-black font-mono text-violet-700">
                            Rp {stats.today_omset.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[11px] text-slate-400 mt-1 block">
                            Real-time dari HP Pendamping
                        </span>
                    </Card>

                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Biaya Flat Dibayar
                        </span>
                        <div className="mt-1.5 text-2xl font-black font-mono text-slate-900">
                            Rp {stats.total_fees_paid.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[11px] text-violet-600 font-semibold mt-1 block">
                            Hemat ~97% dibanding MDR 0.7%
                        </span>
                    </Card>
                </div>

                {/* 7 Days Trend Visual Bar Chart */}
                <Card className="p-6 bg-white border border-slate-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                                Tren Pembayaran 7 Hari Terakhir
                            </h3>
                            <p className="text-xs text-slate-500">
                                Total dana masuk harian yang berhasil diverifikasi otomatis
                            </p>
                        </div>
                        <Badge variant="purple" size="sm">
                            7 Hari
                        </Badge>
                    </div>

                    <div className="pt-4 flex items-end justify-between gap-3 h-48 border-b border-slate-100 pb-2">
                        {daily_trend.map((day, idx) => {
                            const heightPercent = Math.max(Math.round((day.amount / maxAmount) * 100), 6);

                            return (
                                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                                    <span className="text-[10px] font-mono font-bold text-slate-700">
                                        {day.amount > 0 ? `${Math.round(day.amount / 1000)}k` : '0'}
                                    </span>
                                    <div
                                        style={{ height: `${heightPercent}%` }}
                                        className="w-full max-w-[40px] rounded-t-lg bg-gradient-to-t from-violet-600 to-violet-500 hover:to-violet-400 transition-all shadow-xs"
                                        title={`${day.date}: Rp ${day.amount.toLocaleString('id-ID')}`}
                                    />
                                    <span className="text-[10px] text-slate-500 font-medium truncate max-w-[60px] text-center">
                                        {day.date.split(',')[0]}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </Card>

                {/* Bank Distribution & Companion Explainer */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Bank Breakdown */}
                    <Card className="p-5 bg-white border border-slate-200 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <h4 className="font-display font-bold text-slate-900 text-sm">
                                    Distribusi Bank & E-Wallet Pembeli
                                </h4>
                                <p className="text-[11px] text-slate-500">
                                    Berdasarkan notifikasi mutasi yang ditangkap HP Pendamping
                                </p>
                            </div>
                        </div>

                        {bank_stats.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-400">
                                Belum ada data mutasi yang tertangkap.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {bank_stats.map((b, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-bold text-slate-900 font-mono">
                                                {b.bank_name}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
                                                ({b.count} transaksi)
                                            </span>
                                        </div>
                                        <span className="font-mono font-bold text-emerald-700">
                                            Rp {Number(b.total).toLocaleString('id-ID')}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    {/* Companion Health Card */}
                    <Card className="p-5 bg-white border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 rounded-lg bg-violet-100 text-violet-700">
                                    <Smartphone className="size-4" />
                                </div>
                                <h4 className="font-display font-bold text-slate-900 text-sm">
                                    Status HP Pendamping Kasir
                                </h4>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Pastikan ponsel Android kasir Anda selalu dalam keadaan aktif, terhubung ke internet WiFi/4G, dan izin <b>Akses Notifikasi</b> aktif untuk menjamin kecepatan auto-reconcile kurang dari 1 detik.
                            </p>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-500">
                                Mau cek perangkat kasir?
                            </span>
                            <Link
                                href="/dashboard/listeners"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:text-violet-800"
                            >
                                <span>Buka HP Pendamping</span>
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </div>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

