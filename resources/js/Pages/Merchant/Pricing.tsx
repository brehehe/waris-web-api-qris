import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import {
    Layers,
    Calculator,
    Zap,
    Smartphone,
    QrCode,
    ShieldCheck,
    CheckCircle2,
    ArrowRight,
    TrendingDown,
    Wallet,
    HelpCircle
} from 'lucide-react';

interface Props {
    active_fee: number;
    default_fee: number;
    min_topup: number;
    balance: number;
}

export default function PricingIndex({
    active_fee = 100,
    default_fee = 100,
    min_topup = 10000,
    balance = 0,
}: Props) {
    const [calcAmount, setCalcAmount] = useState<number>(250000);

    const mdrBankFee = Math.round(calcAmount * 0.007); // 0.7% standard QRIS MDR
    const warisFee = active_fee;
    const savings = Math.max(0, mdrBankFee - warisFee);
    const savingsPercent = mdrBankFee > 0 ? Math.round((savings / mdrBankFee) * 100) : 0;

    const quickValues = [50000, 100000, 250000, 500000, 1000000];

    const workflowSteps = [
        {
            number: '01',
            title: 'Daftarkan QRIS Statis Toko',
            desc: 'Unggah foto QRIS atau string barcode toko Anda (BCA, Mandiri, BRI, GoPay, OVO, ShopeePay) di menu QRIS SAYA.',
            icon: QrCode,
        },
        {
            number: '02',
            title: 'Hubungkan HP Pendamping',
            desc: 'HP Android kasir yang membaca notifikasi dana masuk dari aplikasi bank/e-wallet dan melapor ke WARIS via background service.',
            icon: Smartphone,
        },
        {
            number: '03',
            title: 'Kunci Nominal Transaksi (Tag 54)',
            desc: 'WARIS secara otomatis mengonversi QRIS toko menjadi QRIS Dinamis standar EMVCo dengan nominal dan invoice terkunci.',
            icon: Zap,
        },
        {
            number: '04',
            title: 'Verifikasi & Webhook Otomatis',
            desc: 'Begitu pembeli transfer, HP Pendamping membaca notifikasi bank dan WARIS memicu webhook lunas ke sistem toko Anda dalam < 1 detik.',
            icon: CheckCircle2,
        },
    ];

    return (
        <AppLayout
            title="Biaya & Cara Kerja"
            subtitle="Skema tarif flat transparan tanpa potongan persentase MDR dan panduan alur kerja teknologi WARIS"
            headerAction={
                <Link
                    href="/dashboard/billing"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 transition-colors"
                >
                    <Wallet className="size-3.5" />
                    <span>Saldo: Rp {balance.toLocaleString('id-ID')}</span>
                </Link>
            }
        >
            <Head title="Biaya & Cara Kerja - WARIS" />

            <div className="space-y-6">
                {/* 3 Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Biaya Generate Flat Anda
                        </span>
                        <div className="mt-1.5 text-3xl font-black font-mono text-violet-700">
                            Rp {active_fee}
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                            Per generate QRIS dinamis (Bukan per %)
                        </span>
                    </Card>

                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Potongan MDR Bank
                        </span>
                        <div className="mt-1.5 text-3xl font-black font-mono text-emerald-600">
                            0.0% (Rp 0)
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                            100% uang masuk utuh ke rekening Anda
                        </span>
                    </Card>

                    <Card className="p-5 bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Minimal Topup Saldo
                        </span>
                        <div className="mt-1.5 text-3xl font-black font-mono text-slate-900">
                            Rp {min_topup.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                            Cukup untuk {Math.floor(min_topup / active_fee)}x generate QRIS
                        </span>
                    </Card>
                </div>

                {/* Interactive Savings Calculator */}
                <Card className="p-6 bg-white border border-slate-200 shadow-xs space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <Calculator className="size-5" />
                        </div>
                        <div>
                            <h3 className="font-display font-bold text-slate-900 text-base">
                                Kalkulator Penghematan Biaya
                            </h3>
                            <p className="text-xs text-slate-500">
                                Bandingkan potongan Payment Gateway konvensional (MDR 0.7%) dengan biaya flat WARIS
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        <div className="lg:col-span-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Simulasi Nilai Transaksi Belanja
                                </label>
                                <Input
                                    type="number"
                                    min={1000}
                                    step={1000}
                                    value={calcAmount}
                                    onChange={(e) => setCalcAmount(Math.max(0, Number(e.target.value)))}
                                    className="font-mono text-xl font-black text-slate-900"
                                />
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {quickValues.map((v) => (
                                    <button
                                        key={v}
                                        type="button"
                                        onClick={() => setCalcAmount(v)}
                                        className={`px-3 py-1 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                                            calcAmount === v
                                                ? 'bg-violet-600 text-white border-violet-600'
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        Rp {v >= 1000000 ? `${v / 1000000} Jt` : `${v / 1000}k`}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="lg:col-span-7 bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase">
                                        Payment Gateway (MDR 0.7%)
                                    </span>
                                    <div className="font-mono font-bold text-rose-600 text-base">
                                        Rp {mdrBankFee.toLocaleString('id-ID')}
                                    </div>
                                    <span className="text-[10px] text-slate-400 block">
                                        Dipotong dari uang masuk
                                    </span>
                                </div>

                                <div className="p-3 bg-white rounded-xl border border-violet-200 space-y-1">
                                    <span className="text-[10px] text-violet-700 font-bold uppercase">
                                        WARIS (Flat Per Generate)
                                    </span>
                                    <div className="font-mono font-bold text-violet-700 text-base">
                                        Rp {warisFee.toLocaleString('id-ID')}
                                    </div>
                                    <span className="text-[10px] text-slate-400 block">
                                        Tanpa potongan omset
                                    </span>
                                </div>
                            </div>

                            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <TrendingDown className="size-5 text-emerald-600" />
                                    <div>
                                        <span className="text-xs font-bold text-emerald-900 block">
                                            Anda Berhemat Rp {savings.toLocaleString('id-ID')} ({savingsPercent}%)!
                                        </span>
                                        <span className="text-[11px] text-emerald-700">
                                            Semakin besar nilai transaksi toko Anda, semakin hemat biaya gateway Anda.
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Workflow Architecture Steps */}
                <div className="space-y-4">
                    <div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Cara Kerja Sistem WARIS
                        </h3>
                        <p className="text-xs text-slate-500">
                            Integrasi cerdas 4 pilar antara QRIS statis toko, HP Pendamping kasir, dan server WARIS
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {workflowSteps.map((step) => {
                            const Icon = step.icon;
                            return (
                                <Card key={step.number} className="p-5 bg-white border border-slate-200 shadow-xs space-y-3 relative overflow-hidden">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-2xl font-black text-slate-200">
                                            {step.number}
                                        </span>
                                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                                            <Icon className="size-4.5" />
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                                            {step.title}
                                        </h4>
                                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                                            {step.desc}
                                        </p>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

