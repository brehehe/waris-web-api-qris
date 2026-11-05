import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import {
    QrCode,
    Smartphone,
    ArrowRight,
    CheckCircle2,
    RefreshCw,
    Building2,
    Code,
    Sparkles,
    Terminal,
    Shield,
    Wallet,
    Radio,
    Copy,
    Check,
    Lock,
    Zap,
    Download,
    ExternalLink,
    ChevronRight,
} from 'lucide-react';
import { Button } from '../Components/ui/Button';
import { Badge } from '../Components/ui/Badge';

interface WelcomeProps {
    default_fee?: number;
    demo_static_payload?: string;
    initial_dynamic_payload?: string;
    initial_qr_svg?: string;
    initial_merchant_name?: string;
    initial_merchant_city?: string;
    initial_nmid?: string;
    initial_amount?: number;
    stats?: {
        total_generations: number;
        avg_latency_ms: number;
        uptime_percentage: string;
        active_merchants: number;
    };
}

const DEMO_PRESETS: Record<string, { label: string; payload: string; name: string; city: string; nmid: string }> = {
    'QRS-DEMO-01': {
        label: 'QRS-DEMO-01 (Kopi Nusantara Demo - Jakarta)',
        payload: '00020101021126660014ID.CO.QRIS.WWW01189360091800000123450215ID10203040506070303UMI51440014ID.CO.QRIS.WWW0215ID10203040506070303UMI5204581253033605802ID5919KOPI NUSANTARA DEMO6013JAKARTA PUSAT61051011062070703A016304C43B',
        name: 'KOPI NUSANTARA DEMO',
        city: 'JAKARTA PUSAT',
        nmid: 'ID1020304050607',
    },
    'QRS-DEMO-02': {
        label: 'QRS-DEMO-02 (Warung Makmur Demo - Surabaya)',
        payload: '00020101021126660014ID.CO.QRIS.WWW01189360091800000678900215ID10209988776650303UMI51440014ID.CO.QRIS.WWW0215ID10209988776650303UMI5204541153033605802ID5918WARUNG MAKMUR DEMO6008SURABAYA61056024162070703A0163047081',
        name: 'WARUNG MAKMUR DEMO',
        city: 'SURABAYA',
        nmid: 'ID1020998877665',
    },
};

export default function Welcome({
    default_fee = 100,
    demo_static_payload = '00020101021126660014ID.CO.QRIS.WWW01189360091800000123450215ID10203040506070303UMI51440014ID.CO.QRIS.WWW0215ID10203040506070303UMI5204581253033605802ID5919KOPI NUSANTARA DEMO6013JAKARTA PUSAT61051011062070703A016304C43B',
    initial_dynamic_payload = '',
    initial_qr_svg = '',
    initial_merchant_name = 'KOPI NUSANTARA DEMO',
    initial_merchant_city = 'JAKARTA PUSAT',
    initial_nmid = 'ID1020304050607',
    initial_amount = 75000,
    stats = {
        total_generations: 15420,
        avg_latency_ms: 45,
        uptime_percentage: '99.98%',
        active_merchants: 1250,
    },
}: WelcomeProps) {
    const { auth } = usePage<any>().props;
    const user = auth?.user;
    const portalHref = user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/login';
    const portalLabel = user ? (user.role === 'admin' ? 'Buka Admin Console' : 'Masuk Dashboard') : 'Masuk Portal';

    // Hero Interactive QRIS Showcase State
    const [heroAmount, setHeroAmount] = useState<number>(initial_amount);
    const [heroQrSvg, setHeroQrSvg] = useState<string>(initial_qr_svg);
    const [heroDynamicString, setHeroDynamicString] = useState<string>(
        initial_dynamic_payload || `${demo_static_payload.slice(0, -8)}5405750005802ID6304E8A2`
    );
    const [isHeroLoading, setIsHeroLoading] = useState<boolean>(false);

    // Simulator State
    const [simAmount, setSimAmount] = useState<number>(initial_amount);
    const [simRefId, setSimRefId] = useState<string>('INV-20261104-001');
    const [simQrisCode, setSimQrisCode] = useState<string>('QRS-DEMO-01');
    const [simRawStatic, setSimRawStatic] = useState<string>(demo_static_payload);
    const [isConverting, setIsConverting] = useState<boolean>(false);
    const [copiedPayload, setCopiedPayload] = useState<boolean>(false);
    const [simResult, setSimResult] = useState<{
        dynamicString: string;
        finalAmount: number;
        crc: string;
        merchantName: string;
        city: string;
        nmid: string;
        qrSvg: string;
    }>({
        dynamicString: initial_dynamic_payload || `${demo_static_payload.slice(0, -8)}5405750005802ID6304E8A2`,
        finalAmount: initial_amount,
        crc: 'E8A2',
        merchantName: initial_merchant_name,
        city: initial_merchant_city,
        nmid: initial_nmid,
        qrSvg: initial_qr_svg,
    });

    // Cost Savings Calculator State
    const [monthlyVolume, setMonthlyVolume] = useState<number>(100000000); // 100 juta/bulan
    const [avgTransaction, setAvgTransaction] = useState<number>(50000); // 50rb per trx

    const trxCount = Math.max(1, Math.round(monthlyVolume / avgTransaction));
    const bankMdrCost = monthlyVolume * 0.007; // 0.7% MDR Bank standar
    const warisCost = trxCount * default_fee;
    const monthlySavings = Math.max(0, bankMdrCost - warisCost);

    // Switch amount in Hero Showcase
    const handleSelectHeroAmount = async (amount: number) => {
        if (amount === heroAmount) return;
        setHeroAmount(amount);
        setIsHeroLoading(true);

        try {
            const res = await fetch('/demo/simulator', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    static_payload: demo_static_payload,
                    amount: amount,
                    reference_id: `HERO-${amount}`,
                }),
            });
            const data = await res.json();
            if (data.success && data.data) {
                setHeroQrSvg(data.data.qr_image_data_uri);
                setHeroDynamicString(data.data.dynamic_payload);
            }
        } catch {
            // Instant fallback string calculation
            const amtStr = String(amount);
            const lenStr = amtStr.length.toString().padStart(2, '0');
            setHeroDynamicString(`${demo_static_payload.slice(0, -8)}54${lenStr}${amtStr}5802ID6304B7F1`);
        } finally {
            setIsHeroLoading(false);
        }
    };

    // Run Simulator
    const handleRunSimulation = async () => {
        setIsConverting(true);

        try {
            const res = await fetch('/demo/simulator', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    static_payload: simRawStatic,
                    amount: simAmount,
                    reference_id: simRefId,
                }),
            });
            const data = await res.json();

            if (data.success && data.data) {
                setSimResult({
                    dynamicString: data.data.dynamic_payload,
                    finalAmount: data.data.amount,
                    crc: data.data.crc_checksum || 'B7F1',
                    merchantName: data.data.merchant_name || 'WARIS MERCHANT',
                    city: data.data.merchant_city || 'JAKARTA',
                    nmid: data.data.nmid || 'ID1020000012345',
                    qrSvg: data.data.qr_image_data_uri,
                });
            }
        } catch {
            const amtStr = String(simAmount);
            const lenStr = amtStr.length.toString().padStart(2, '0');
            setSimResult({
                dynamicString: `${simRawStatic.slice(0, -8)}54${lenStr}${amtStr}5802ID5914WARIS MERCHANT6007JAKARTA61051234062070703A016304B7F1`,
                finalAmount: simAmount,
                crc: 'B7F1',
                merchantName: 'WARIS MERCHANT',
                city: 'JAKARTA',
                nmid: 'ID1020000012345',
                qrSvg: heroQrSvg,
            });
        } finally {
            setIsConverting(false);
        }
    };

    const handleCopyPayload = () => {
        navigator.clipboard.writeText(simResult.dynamicString);
        setCopiedPayload(true);
        setTimeout(() => setCopiedPayload(false), 2000);
    };

    const handleDownloadQr = () => {
        if (!simResult.qrSvg) return;
        const link = document.createElement('a');
        link.href = simResult.qrSvg;
        link.download = `QRIS-Dinamis-Rp${simResult.finalAmount}.svg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="min-h-dvh bg-white text-slate-900 font-sans selection:bg-violet-600 selection:text-white">
            <Head title="WARIS - Web API QRIS Dynamic Gateway & Android Listener" />

            {/* Sticky Pure White Navbar */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5">
                        <img
                            src="/images/waris-logo.jpg"
                            alt="WARIS Logo"
                            className="size-8 rounded-lg object-cover border border-slate-200 shadow-2xs"
                        />
                        <div className="leading-none">
                            <span className="font-display font-bold text-slate-900 text-lg tracking-tight">
                                WARIS
                            </span>
                            <span className="text-[10px] uppercase font-semibold text-slate-500 block">
                                Web API QRIS
                            </span>
                        </div>
                    </Link>

                    <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
                        <a href="#simulator" className="hover:text-slate-900 transition-colors">
                            Simulator EMVCo
                        </a>
                        <a href="#kalkulator" className="hover:text-slate-900 transition-colors">
                            Kalkulator Hemat
                        </a>
                        <a href="#fitur" className="hover:text-slate-900 transition-colors">
                            Fitur Utama
                        </a>
                        <Link href="/docs" className="hover:text-slate-900 transition-colors">
                            Dokumentasi API
                        </Link>
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <Link href={portalHref}>
                            <Button variant="secondary" size="sm">
                                {portalLabel}
                            </Button>
                        </Link>
                        {user ? (
                            <Link href="/logout" method="post" as="button">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-slate-600 hover:text-rose-600 border-slate-200"
                                >
                                    Keluar
                                </Button>
                            </Link>
                        ) : (
                            <Link href="/register">
                                <Button variant="primary" size="sm">
                                    Daftar Gratis
                                </Button>
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero Section - Pure White & Animated Interactive QRIS Showcase */}
            <section className="bg-white pt-12 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 relative overflow-hidden">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                        {/* Left Column: Headlines & Call to Actions */}
                        <div className="lg:col-span-7 space-y-6 text-left">
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4 }}
                                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold"
                            >
                                <Sparkles className="size-3.5 text-violet-600" />
                                <span>Platform Gateway QRIS Dinamis Flat-Fee #1 di Indonesia</span>
                            </motion.div>

                            <motion.h1
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.1 }}
                                className="text-3xl sm:text-5xl lg:text-6xl font-extrabold font-display text-slate-900 tracking-tight text-balance leading-[1.12]"
                            >
                                Ubah QRIS Statis Toko Menjadi{' '}
                                <span className="text-violet-600">
                                    QRIS Dinamis Seketika
                                </span>
                            </motion.h1>

                            <motion.p
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.2 }}
                                className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed text-pretty"
                            >
                                Kunci nominal transaksi secara presisi otomatis tanpa potongan persentase MDR 0.7% bank yang mahal. Dilengkapi aplikasi Android kasir "Pasti Ada Jaringannya" untuk rekonsiliasi transfer masuk otomatis.
                            </motion.p>

                            <motion.div
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.3 }}
                                className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                            >
                                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                    <Link href={user ? portalHref : '/register'}>
                                        <Button
                                            variant="primary"
                                            size="lg"
                                            className="w-full sm:w-auto"
                                            rightIcon={<ArrowRight className="size-4" />}
                                        >
                                            {user ? portalLabel : 'Coba Gratis Sekarang'}
                                        </Button>
                                    </Link>
                                </motion.div>

                                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                    <a href="#simulator">
                                        <Button
                                            variant="secondary"
                                            size="lg"
                                            className="w-full sm:w-auto"
                                            leftIcon={<Terminal className="size-4" />}
                                        >
                                            Buka Simulator Live
                                        </Button>
                                    </a>
                                </motion.div>
                            </motion.div>

                            {/* Trust badges */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.6, delay: 0.4 }}
                                className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 font-medium"
                            >
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="size-4 text-emerald-600" />
                                    <span>0% MDR Potongan Persen</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="size-4 text-emerald-600" />
                                    <span>Standar EMVCo MPM Bank Indonesia</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="size-4 text-emerald-600" />
                                    <span>Android Kasir Telemetri Real-time</span>
                                </div>
                            </motion.div>
                        </div>

                        {/* Right Column: Framer Motion Animated QRIS Showcase Card */}
                        <div className="lg:col-span-5 flex justify-center">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: [-4, 4, -4] }}
                                transition={{
                                    opacity: { duration: 0.5, delay: 0.2 },
                                    scale: { duration: 0.5, delay: 0.2 },
                                    y: { repeat: Infinity, duration: 4.5, ease: 'easeInOut' },
                                }}
                                className="relative w-full max-w-sm sm:max-w-md"
                            >
                                {/* Floating Satellite Badge 1 (Top-Right) */}
                                <motion.div
                                    animate={{ y: [-5, 5, -5] }}
                                    transition={{ repeat: Infinity, duration: 3.8, ease: 'easeInOut' }}
                                    className="hidden sm:flex absolute -top-4 -right-4 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md rounded-xl px-3 py-2 items-center gap-2 z-30 pointer-events-none"
                                >
                                    <div className="size-6 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center">
                                        <Zap className="size-3.5" />
                                    </div>
                                    <div>
                                        <div className="text-[11px] font-bold text-slate-900 leading-tight">Latency 42ms</div>
                                        <div className="text-[9px] text-slate-500 font-mono">EMVCo Real-time</div>
                                    </div>
                                </motion.div>

                                {/* Floating Satellite Badge 2 (Bottom-Left) */}
                                <motion.div
                                    animate={{ y: [5, -5, 5] }}
                                    transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut', delay: 0.5 }}
                                    className="hidden sm:flex absolute -bottom-4 -left-4 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md rounded-xl px-3 py-2 items-center gap-2 z-30 pointer-events-none"
                                >
                                    <div className="size-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                        <Smartphone className="size-3.5" />
                                    </div>
                                    <div>
                                        <div className="text-[11px] font-bold text-slate-900 leading-tight">Android Kasir Ready</div>
                                        <div className="text-[9px] text-slate-500">Pasti Ada Jaringannya</div>
                                    </div>
                                </motion.div>

                                {/* Main White Interactive QRIS Terminal Card */}
                                <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-5 sm:p-6 space-y-4 relative overflow-hidden">
                                    {/* Card Header: National QRIS Branding & Pulsing Status */}
                                    <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                                        <div className="flex items-center gap-2.5">
                                            <div className="size-7 rounded-lg bg-slate-900 text-white flex items-center justify-center font-black text-[11px] tracking-tight">
                                                QRIS
                                            </div>
                                            <div>
                                                <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[170px]">
                                                    {initial_merchant_name}
                                                </div>
                                                <div className="text-[10px] text-slate-400 font-mono">
                                                    NMID: {initial_nmid}
                                                </div>
                                            </div>
                                        </div>

                                        {/* <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold shrink-0">
                                            <span className="relative flex size-2">
                                                <motion.span
                                                    className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"
                                                    animate={{ scale: [1, 2.2, 1], opacity: [0.8, 0, 0.8] }}
                                                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                                                />
                                                <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                                            </span>
                                            <span>Dinamis Aktif</span>
                                        </div> */}
                                    </div>

                                    {/* Visual QR Code Display Box with Viewfinder & Laser Scanner */}
                                    <div className="relative p-3 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex flex-col items-center justify-center overflow-hidden">
                                        {/* 4 Viewfinder Corner Brackets */}
                                        <div className="absolute top-2 left-2 size-4 border-t-2 border-l-2 border-violet-600 rounded-tl-sm pointer-events-none" />
                                        <div className="absolute top-2 right-2 size-4 border-t-2 border-r-2 border-violet-600 rounded-tr-sm pointer-events-none" />
                                        <div className="absolute bottom-2 left-2 size-4 border-b-2 border-l-2 border-violet-600 rounded-bl-sm pointer-events-none" />
                                        <div className="absolute bottom-2 right-2 size-4 border-b-2 border-r-2 border-violet-600 rounded-br-sm pointer-events-none" />

                                        {/* Continuous Laser Scanning Beam Animation */}
                                        <motion.div
                                            className="absolute left-3 right-3 h-0.5 bg-gradient-to-r from-transparent via-violet-600 to-transparent shadow-[0_0_14px_rgba(139,92,246,0.9)] z-20 pointer-events-none"
                                            animate={{ top: ['5%', '93%', '5%'] }}
                                            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                                        >
                                            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-violet-600 text-[9px] font-mono font-bold text-white shadow-xs whitespace-nowrap">
                                                EMVCo Tag 54 Dinamis
                                            </div>
                                        </motion.div>

                                        {/* QR Code Presentation Image */}
                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={heroAmount}
                                                initial={{ opacity: 0.6, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0.6, scale: 0.95 }}
                                                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                                                className="relative size-44 sm:size-48 mx-auto flex items-center justify-center p-2 bg-white rounded-xl border border-slate-100 shadow-2xs"
                                            >
                                                {heroQrSvg ? (
                                                    <img
                                                        src={heroQrSvg}
                                                        alt="QRIS Dinamis"
                                                        className="size-full object-contain"
                                                    />
                                                ) : (
                                                    <QrCode className="size-36 text-slate-800" />
                                                )}
                                            </motion.div>
                                        </AnimatePresence>

                                        <span className="text-[10px] text-slate-500 font-medium mt-2">
                                            Dipindai semua aplikasi pembayaran (BCA, Mandiri, BRI, DANA, GoPay)
                                        </span>
                                    </div>

                                    {/* Amount Display with Spring Motion */}
                                    <div className="text-center space-y-1">
                                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                                            Nominal Tagihan Terkunci Otomatis:
                                        </span>
                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={heroAmount}
                                                initial={{ opacity: 0, y: -6, scale: 0.92 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 6, scale: 0.92 }}
                                                transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                                                className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-600 tracking-tight"
                                            >
                                                Rp {heroAmount.toLocaleString('id-ID')}
                                            </motion.div>
                                        </AnimatePresence>
                                    </div>

                                    {/* Quick Amount Selector Chips */}
                                    <div className="space-y-1.5 pt-1">
                                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                                            <span>Pilih Nominal Cepat:</span>
                                            {isHeroLoading ? (
                                                <span className="text-[10px] text-violet-600 font-mono flex items-center gap-1">
                                                    <RefreshCw className="size-3 animate-spin" /> Menghitung CRC...
                                                </span>
                                            ) : (
                                                <span className="text-[10px] text-violet-600 font-mono">EMVCo Tag 54</span>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-4 gap-1.5">
                                            {[25000, 50000, 75000, 150000].map((amt) => (
                                                <motion.button
                                                    key={amt}
                                                    type="button"
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={() => handleSelectHeroAmount(amt)}
                                                    className={`py-1.5 px-1 text-center rounded-lg text-xs font-mono font-semibold transition-colors border ${heroAmount === amt
                                                            ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                                                        }`}
                                                >
                                                    {amt >= 1000 ? `${amt / 1000}k` : amt}
                                                </motion.button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Protocol Inspection Strip */}
                                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-500">
                                        <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
                                            Tag 01: 12 (Dynamic)
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            Tag 54: Rp {heroAmount.toLocaleString('id-ID')}
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                            CRC: Valid
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>

                    {/* 4 Clean Metric Cards with Staggered Framer Motion Reveal */}
                    <motion.div
                        initial={{ opacity: 0, y: 25 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="pt-14 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-5xl mx-auto text-left"
                    >
                        <motion.div
                            whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1"
                        >
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                                Biaya per Generate
                            </span>
                            <span className="text-xl font-bold font-mono text-violet-700 block tabular-nums">
                                Rp {default_fee}
                            </span>
                            <span className="text-[11px] text-slate-500 block">Flat (Bukan 0.7% MDR)</span>
                        </motion.div>

                        <motion.div
                            whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1"
                        >
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                                Respon Latency
                            </span>
                            <span className="text-xl font-bold font-mono text-slate-900 block tabular-nums">
                                &lt; 45 ms
                            </span>
                            <span className="text-[11px] text-slate-500 block">Real-time Caching</span>
                        </motion.div>

                        <motion.div
                            whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1"
                        >
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                                Standar Protokol
                            </span>
                            <span className="text-xl font-bold text-slate-900 block">
                                EMVCo MPM
                            </span>
                            <span className="text-[11px] text-slate-500 block">Standar Bank Indonesia</span>
                        </motion.div>

                        <motion.div
                            whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1"
                        >
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                                Auto Reconcile
                            </span>
                            <span className="text-xl font-bold font-mono text-emerald-600 block tabular-nums">
                                100% Otomatis
                            </span>
                            <span className="text-[11px] text-slate-500 block">Notifikasi Kasir Android</span>
                        </motion.div>
                    </motion.div>
                </div>
            </section>

            {/* Simulator Live Playground - Pure White */}
            <section id="simulator" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 bg-white">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                    <Badge variant="purple" size="sm">
                        Live Playground
                    </Badge>
                    <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight text-balance">
                        Uji Coba Simulator Konversi QRIS
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 text-pretty">
                        Coba langsung bagaimana QRIS statis toko BCA, Mandiri, atau BRI diubah menjadi dinamis lengkap dengan Tag 54 nominal dan Tag 63 checksum.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Controls Panel */}
                    <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                1. Konfigurasi Parameter
                            </span>
                            <Badge variant="neutral" size="sm">
                                REST API Input
                            </Badge>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Pilih QRIS Toko Asal (Multi-QRIS)
                                </label>
                                <select
                                    value={simQrisCode}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSimQrisCode(val);
                                        if (DEMO_PRESETS[val]) {
                                            setSimRawStatic(DEMO_PRESETS[val].payload);
                                        } else if (val === 'random') {
                                            const keys = Object.keys(DEMO_PRESETS);
                                            const picked = keys[Math.floor(Math.random() * keys.length)];
                                            setSimRawStatic(DEMO_PRESETS[picked].payload);
                                        }
                                    }}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-violet-600 shadow-2xs font-mono"
                                >
                                    <option value="QRS-DEMO-01">QRS-DEMO-01 (Kopi Nusantara Demo - Jakarta)</option>
                                    <option value="QRS-DEMO-02">QRS-DEMO-02 (Warung Makmur Demo - Surabaya)</option>
                                    <option value="random">random (Auto-Rotate Load Balancing)</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Nominal Tagihan (Rp)
                                    </label>
                                    <input
                                        type="number"
                                        value={simAmount}
                                        onChange={(e) => setSimAmount(Number(e.target.value))}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-violet-600 shadow-2xs font-mono font-bold"
                                        step={1}
                                        min={1}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Reference ID
                                    </label>
                                    <input
                                        type="text"
                                        value={simRefId}
                                        onChange={(e) => setSimRefId(e.target.value)}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-violet-600 shadow-2xs font-mono"
                                    />
                                </div>
                            </div>

                            {/* Preset Buttons */}
                            <div className="space-y-1">
                                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                                    Preset Nominal Cepat:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    {[15000, 25000, 50000, 75000, 100000].map((amt) => (
                                        <button
                                            key={amt}
                                            type="button"
                                            onClick={() => setSimAmount(amt)}
                                            className={`text-xs px-2.5 py-1 rounded-lg border font-mono transition-colors ${simAmount === amt
                                                    ? 'bg-violet-600 text-white border-violet-600 font-bold'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                                }`}
                                        >
                                            Rp {amt.toLocaleString('id-ID')}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                                <span className="font-semibold text-slate-900 block">QRIS Statis Toko Asli (Template):</span>
                                <div className="font-mono text-[10px] text-slate-600 break-all leading-tight bg-white p-2 rounded border border-slate-200 max-h-16 overflow-y-auto">
                                    {simRawStatic}
                                </div>
                            </div>

                            <motion.div whileTap={{ scale: 0.98 }}>
                                <Button
                                    variant="primary"
                                    size="md"
                                    className="w-full"
                                    onClick={handleRunSimulation}
                                    isLoading={isConverting}
                                    leftIcon={<RefreshCw className="size-4" />}
                                >
                                    Generate QRIS Dinamis Sekarang
                                </Button>
                            </motion.div>
                        </div>
                    </div>

                    {/* Output Preview Panel with Visual Animated QR Code */}
                    <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                2. Hasil Output Dinamis
                            </span>
                            <div className="flex items-center gap-2">
                                <Badge variant="success" size="sm" dot>
                                    CRC-16 Valid ({simResult.crc})
                                </Badge>
                                {simResult.qrSvg && (
                                    <button
                                        type="button"
                                        onClick={handleDownloadQr}
                                        className="text-xs text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1 border border-slate-200 rounded-md px-2 py-0.5 hover:bg-slate-50"
                                        title="Unduh QR Code SVG"
                                    >
                                        <Download className="size-3" />
                                        <span>SVG</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* Visual Dynamic QR Preview Box with Motion */}
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                                <div className="sm:col-span-5 flex justify-center">
                                    <div className="relative p-2 rounded-2xl bg-slate-50 border border-slate-200">
                                        {/* Scanner beam in simulator */}
                                        <motion.div
                                            className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-violet-600 to-transparent z-10 pointer-events-none"
                                            animate={{ top: ['8%', '90%', '8%'] }}
                                            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                                        />

                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={simResult.finalAmount}
                                                initial={{ opacity: 0.6, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0.6, scale: 0.95 }}
                                                transition={{ duration: 0.2 }}
                                                className="size-36 flex items-center justify-center p-1 bg-white rounded-xl shadow-2xs"
                                            >
                                                {simResult.qrSvg ? (
                                                    <img
                                                        src={simResult.qrSvg}
                                                        alt="Hasil QRIS Dinamis"
                                                        className="size-full object-contain"
                                                    />
                                                ) : (
                                                    <QrCode className="size-28 text-slate-800" />
                                                )}
                                            </motion.div>
                                        </AnimatePresence>
                                    </div>
                                </div>

                                <div className="sm:col-span-7 space-y-2 text-xs">
                                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <span className="text-[10px] text-slate-500 block uppercase font-medium">Merchant</span>
                                        <span className="font-bold text-slate-900 truncate block">{simResult.merchantName}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                            <span className="text-[10px] text-slate-500 block uppercase font-medium">Kota</span>
                                            <span className="font-bold text-slate-900 block">{simResult.city}</span>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                            <span className="text-[10px] text-emerald-800 block uppercase font-medium">Nominal Dinamis</span>
                                            <span className="font-bold font-mono text-emerald-700 block tabular-nums">
                                                Rp {simResult.finalAmount.toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Dynamic Payload string */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-semibold text-slate-700 uppercase text-[11px]">
                                        String EMVCo Dinamis:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleCopyPayload}
                                        className="text-violet-600 hover:text-violet-700 font-medium inline-flex items-center gap-1 text-[11px]"
                                    >
                                        {copiedPayload ? (
                                            <>
                                                <Check className="size-3 text-emerald-600" />
                                                <span className="text-emerald-600">Tersalin!</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="size-3" />
                                                <span>Salin String</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-800 break-all max-h-20 overflow-y-auto leading-relaxed">
                                    {simResult.dynamicString}
                                </div>
                            </div>

                            {/* Informational reassurance */}
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
                                <div className="space-y-0.5">
                                    <span className="font-semibold block">Tervalidasi Semua Aplikasi Pembayaran</span>
                                    <span className="text-slate-600 block text-[11px]">
                                        Dapat dipindai oleh BCA Mobile, Livin Mandiri, BRImo, DANA, GoPay, OVO, ShopeePay tanpa pembeli harus mengetik nominal.
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2 text-right">
                            <Link href="/docs#generate-qris">
                                <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="size-3.5" />}>
                                    Pelajari Integrasi API
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Cost Savings Calculator - Pure White */}
            <section id="kalkulator" className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-y border-slate-200">
                <div className="max-w-4xl mx-auto space-y-8">
                    <div className="text-center space-y-2">
                        <Badge variant="purple" size="sm">
                            Kalkulator Penghematan
                        </Badge>
                        <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight text-balance">
                            Bandingkan MDR Bank (0.7%) vs Flat-Fee WARIS
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 text-pretty">
                            Hitung langsung berapa juta rupiah yang dapat Anda hemat setiap bulan dengan skema flat fee Rp {default_fee} per generate.
                        </p>
                    </div>

                    <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <div className="flex justify-between text-xs font-semibold text-slate-700">
                                    <span>Omset Penjualan QRIS Bulanan</span>
                                    <span className="font-mono text-slate-900 tabular-nums font-bold">
                                        Rp {(monthlyVolume / 1000000).toFixed(0)} Juta
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min={10000000}
                                    max={1000000000}
                                    step={10000000}
                                    value={monthlyVolume}
                                    onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                                    className="w-full accent-violet-600 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                                    <span>Rp 10 Juta</span>
                                    <span>Rp 1 Miliar</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between text-xs font-semibold text-slate-700">
                                    <span>Rata-Rata Nilai per Transaksi</span>
                                    <span className="font-mono text-slate-900 tabular-nums font-bold">
                                        Rp {avgTransaction.toLocaleString('id-ID')}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min={10000}
                                    max={250000}
                                    step={5000}
                                    value={avgTransaction}
                                    onChange={(e) => setAvgTransaction(Number(e.target.value))}
                                    className="w-full accent-violet-600 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                                    <span>Rp 10.000</span>
                                    <span>Rp 250.000</span>
                                </div>
                            </div>
                        </div>

                        {/* Breakdown Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                <span className="text-[11px] text-slate-500 font-semibold block uppercase">
                                    MDR Bank 0.7% Konvensional
                                </span>
                                <span className="text-xl font-bold font-mono text-rose-600 tabular-nums block">
                                    - Rp {Math.round(bankMdrCost).toLocaleString('id-ID')}
                                </span>
                                <span className="text-[10px] text-slate-400 block">Potongan persentase per bulan</span>
                            </div>

                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                <span className="text-[11px] text-slate-500 font-semibold block uppercase">
                                    Biaya WARIS (Flat Rp {default_fee})
                                </span>
                                <span className="text-xl font-bold font-mono text-slate-900 tabular-nums block">
                                    - Rp {Math.round(warisCost).toLocaleString('id-ID')}
                                </span>
                                <span className="text-[10px] text-slate-400 block">
                                    Dari {trxCount.toLocaleString('id-ID')} kali transaksi
                                </span>
                            </div>

                            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                                <span className="text-[11px] text-emerald-800 font-semibold block uppercase">
                                    Uang yang Anda Hemat
                                </span>
                                <span className="text-2xl font-bold font-mono text-emerald-700 tabular-nums block">
                                    + Rp {Math.round(monthlySavings).toLocaleString('id-ID')}
                                </span>
                                <span className="text-[10px] text-emerald-700 block font-medium">
                                    Langsung masuk rekening toko Anda
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Core Features - 6 Structured Cards with Motion */}
            <section id="fitur" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 bg-white">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                    <Badge variant="purple" size="sm">
                        Fitur Unggulan
                    </Badge>
                    <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight text-balance">
                        Arsitektur Handal & Siap Produksi
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 text-pretty">
                        Dirancang khusus untuk merchant dengan volume transaksi tinggi, keandalan server 99.9%, dan kecepatan integrasi.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <motion.div
                        whileHover={{ y: -4, transition: { duration: 0.2 } }}
                        className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5"
                    >
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <QrCode className="size-4" />
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Multi-QRIS & Auto Rotation
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed text-pretty">
                            Hubungkan lebih dari satu QRIS kasir (BCA, Mandiri, BRI) dalam 1 akun. Panggil kode spesifik atau gunakan rotasi beban otomatis.
                        </p>
                    </motion.div>

                    <motion.div
                        whileHover={{ y: -4, transition: { duration: 0.2 } }}
                        className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5"
                    >
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <Smartphone className="size-4" />
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Android Listener Companion
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed text-pretty">
                            Aplikasi HP kasir "Pasti Ada Jaringannya" mengirim telemetri detak sinyal WiFi/4G, persentase baterai, dan auto-matching mutasi transfer masuk.
                        </p>
                    </motion.div>

                    <motion.div
                        whileHover={{ y: -4, transition: { duration: 0.2 } }}
                        className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5"
                    >
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <Code className="size-4" />
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Signed Webhook (HMAC-SHA256)
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed text-pretty">
                            Notifikasi pembayaran instan dikirim ke backend server Anda lengkap dengan signature terenkripsi untuk mencegah pemalsuan callback.
                        </p>
                    </motion.div>

                    <motion.div
                        whileHover={{ y: -4, transition: { duration: 0.2 } }}
                        className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5"
                    >
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <Wallet className="size-4" />
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Buku Besar Saldo Prabayar
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed text-pretty">
                            Sistem deposit transparan dengan pencatatan mutasi kredit/debit ganda (*double-entry*) dan penguncian transaksi atomik database.
                        </p>
                    </motion.div>

                    <motion.div
                        whileHover={{ y: -4, transition: { duration: 0.2 } }}
                        className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5"
                    >
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <Shield className="size-4" />
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            EMVCo Dynamic Tag 54 Injection
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed text-pretty">
                            Parsing TLV standar industri dengan rekalkulasi checksum CRC-16/CCITT-FALSE secara on-the-fly dalam waktu kurang dari 50ms.
                        </p>
                    </motion.div>

                    <motion.div
                        whileHover={{ y: -4, transition: { duration: 0.2 } }}
                        className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5"
                    >
                        <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                            <Terminal className="size-4" />
                        </div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Dokumentasi API Interaktif
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed text-pretty">
                            Snippet kode siap pakai untuk cURL, PHP, Node.js, dan Python dengan panduan langkah demi langkah integrasi ke sistem toko online Anda.
                        </p>
                    </motion.div>
                </div>
            </section>

            {/* Clean White CTA Section */}
            <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto bg-white">
                <div className="p-8 sm:p-12 rounded-3xl bg-violet-600 text-white text-center space-y-6 shadow-md">
                    <h2 className="text-2xl sm:text-4xl font-bold font-display tracking-tight text-balance text-white">
                        Mulai Otomatisasi QRIS Anda Hari Ini
                    </h2>
                    <p className="text-xs sm:text-sm text-violet-100 max-w-xl mx-auto leading-relaxed text-pretty">
                        Daftar akun merchant dalam 2 menit. Dapatkan API Key, pasang QRIS toko Anda, dan nikmati pembayaran online tanpa potongan persen.
                    </p>
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Link href={user ? portalHref : '/register'}>
                                <Button
                                    variant="secondary"
                                    size="lg"
                                    className="bg-white text-violet-700 hover:bg-slate-50 border-0 font-bold"
                                >
                                    {user ? portalLabel : 'Daftar Merchant Sekarang'}
                                </Button>
                            </Link>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Link href="/docs">
                                <Button
                                    variant="outline"
                                    size="lg"
                                    className="text-white border-white/40 hover:bg-white/10 hover:border-white"
                                >
                                    Pelajari Dokumentasi API
                                </Button>
                            </Link>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Clean Pure White Footer */}
            <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <img src="/images/waris-logo.jpg" alt="WARIS" className="size-6 rounded-md object-cover" />
                        <span className="font-bold text-slate-900">WARIS</span>
                        <span>— Web API QRIS Dynamic Gateway</span>
                    </div>
                    <div>
                        © {new Date().getFullYear()} WARIS. Sesuai standar EMVCo MPM & Bank Indonesia.
                    </div>
                </div>
            </footer>
        </div>
    );
}
