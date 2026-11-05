import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Download,
    Smartphone,
    QrCode,
    ShieldCheck,
    CheckCircle2,
    Copy,
    Check,
    ArrowRight,
    ExternalLink,
    Zap,
    Bell
} from 'lucide-react';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';

interface Props {
    app_version: string;
    apk_download_url: string;
    web_app_url: string;
    sample_pairing_code: string;
}

export default function CompanionDownload({
    app_version = '1.2.0-android',
    apk_download_url = '/download/companion.apk',
    web_app_url = '/companion',
    sample_pairing_code = 'WRS-DEMO',
}: Props) {
    const [copied, setCopied] = useState(false);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="min-h-dvh bg-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-8 font-sans selection:bg-violet-600 selection:text-white">
            <Head title="Download Aplikasi HP Pendamping Kasir - WARIS" />

            {/* Top Navigation */}
            <div className="max-w-4xl mx-auto w-full flex items-center justify-between pb-6 border-b border-slate-800">
                <Link href="/" className="flex items-center gap-2.5">
                    <img
                        src="/images/waris-logo.jpg"
                        alt="WARIS Logo"
                        className="size-8 rounded-lg object-cover border border-slate-700 shadow-xs"
                    />
                    <div>
                        <span className="font-display font-bold text-white text-base tracking-tight block">
                            WARIS Companion
                        </span>
                        <span className="text-[10px] text-violet-400 font-semibold uppercase block -mt-0.5">
                            HP Pendamping Kasir
                        </span>
                    </div>
                </Link>

                <div className="flex items-center gap-2">
                    <Link
                        href="/dashboard/listeners"
                        className="text-xs font-semibold text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
                    >
                        Kembali ke Dashboard
                    </Link>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto w-full my-auto py-8 space-y-8">
                {/* Hero Box */}
                <div className="text-center space-y-3 max-w-2xl mx-auto">
                    <Badge variant="purple" size="md">
                        Versi {app_version} • Android 8.0 s/d Android 15
                    </Badge>
                    <h1 className="font-display font-black text-white text-2xl sm:text-4xl tracking-tight leading-tight">
                        Download Aplikasi HP Pendamping Kasir
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed text-pretty">
                        Aplikasi yang dipasang di HP Android kasir toko Anda. Otomatis membaca notifikasi transfer uang masuk dari aplikasi bank & e-wallet, lalu melaporkannya ke server WARIS dalam hitungan milidetik.
                    </p>
                </div>

                {/* 2 Primary Action Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Option 1: Download Native APK */}
                    <div className="p-6 rounded-3xl bg-slate-800/80 border border-slate-700/80 shadow-xl space-y-5 flex flex-col justify-between">
                        <div className="space-y-3">
                            <div className="size-12 rounded-2xl bg-violet-600/20 border border-violet-500/30 text-violet-400 flex items-center justify-center">
                                <Download className="size-6" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-white text-base">
                                    Opsi 1: Download File APK Android
                                </h3>
                                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                                    Unduh berkas instalasi APK langsung ke HP Android kasir Anda. Mendukung auto-start, battery optimization bypass, dan background notification listening.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-700/60">
                            <a
                                href={apk_download_url}
                                download="WARIS-Companion-v1.2.0.apk"
                                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow-lg transition-all"
                            >
                                <Download className="size-4" />
                                <span>Download File APK (v{app_version})</span>
                            </a>
                            <span className="text-[10px] text-slate-500 text-center block">
                                Ukuran: ~17 MB • Bebas Iklan & Tanpa Akses Saldo Rekening
                            </span>
                        </div>
                    </div>

                    {/* Option 2: Instant PWA Mobile Web */}
                    <div className="p-6 rounded-3xl bg-slate-800/80 border border-slate-700/80 shadow-xl space-y-5 flex flex-col justify-between">
                        <div className="space-y-3">
                            <div className="size-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                                <Smartphone className="size-6" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-white text-base">
                                    Opsi 2: Pasang Instan via Web PWA
                                </h3>
                                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                                    Buka link di browser Chrome HP kasir, lalu klik <b>"Tambahkan ke Layar Utama" (Add to Home screen)</b>. Aplikasi akan langsung terpasang di homescreen tanpa perlu instal file APK.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-700/60">
                            <a
                                href={web_app_url}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold bg-slate-700 hover:bg-slate-600 text-white shadow-md transition-all"
                            >
                                <ExternalLink className="size-4" />
                                <span>Buka Web Companion di HP</span>
                            </a>
                            <span className="text-[10px] text-slate-500 text-center block font-mono">
                                {web_app_url}
                            </span>
                        </div>
                    </div>
                </div>

                {/* 4 Step Setup Guide */}
                <div className="p-6 rounded-3xl bg-slate-950/60 border border-slate-800 space-y-6">
                    <div>
                        <h3 className="font-display font-bold text-white text-base">
                            Panduan Pemasangan & Pairing HP Kasir (4 Langkah)
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Ikuti langkah mudah berikut agar HP kasir Anda langsung terhubung ke akun WARIS
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                            <span className="font-mono text-violet-400 font-bold block text-sm">
                                01. Buka Aplikasi
                            </span>
                            <p className="text-slate-300 leading-relaxed">
                                Buka aplikasi <b>WARIS Companion</b> yang baru dipasang di HP kasir Android Anda.
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                            <span className="font-mono text-violet-400 font-bold block text-sm">
                                02. Pairing Mobile
                            </span>
                            <p className="text-slate-300 leading-relaxed">
                                Masukkan <b>Kode Pairing 6-Karakter</b> atau scan QR Code pairing yang ada di menu <b>HP Pendamping</b>. Tanpa perlu username & password!
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                            <span className="font-mono text-violet-400 font-bold block text-sm">
                                03. Izin Notifikasi
                            </span>
                            <p className="text-slate-300 leading-relaxed">
                                Berikan izin <b>Notification Access (Akses Notifikasi)</b> di Pengaturan Android agar aplikasi dapat membaca mutasi masuk BCA, Mandiri, BRI, dll.
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                            <span className="font-mono text-emerald-400 font-bold block text-sm">
                                04. Selesai!
                            </span>
                            <p className="text-slate-300 leading-relaxed">
                                Status HP akan berubah menjadi <b>ONLINE & TERHUBUNG</b>. Pembayaran QRIS dari pembeli otomatis terkonfirmasi instan.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="max-w-4xl mx-auto w-full text-center pt-6 border-t border-slate-800 text-[11px] text-slate-500">
                WARIS Gateway Platform • Solusi QRIS Dinamis Flat-Fee #1 di Indonesia
            </div>
        </div>
    );
}

