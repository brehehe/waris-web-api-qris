import React, { useState, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import {
    Wallet,
    Plus,
    Copy,
    Check,
    UploadCloud,
    ArrowUpRight,
    ArrowDownLeft,
    CheckCircle2,
    QrCode,
    Receipt,
    ExternalLink,
    Sparkles,
    Eye,
    RefreshCw,
    Clock,
    Zap,
    ShieldCheck,
    XCircle,
    AlertTriangle,
    Camera,
} from 'lucide-react';
import { QrisPhotoUploader, QrisDecodedData } from '../../Components/ui/QrisPhotoUploader';

interface QrisTopupData {
    image?: string | null;
    payload?: string | null;
    merchant_name: string;
    merchant_city: string;
    nmid: string;
    instructions: string;
    base_svg?: string | null;
    pending_dynamic_svg?: string | null;
    pending_dynamic_payload?: string | null;
}

interface TopupRequestItem {
    id: string;
    invoice_number: string;
    amount: number;
    unique_code: number;
    total_pay: number;
    payment_method: string;
    status: 'pending' | 'approved' | 'rejected' | 'expired' | 'cancelled';
    proof_file: string | null;
    created_at: string;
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
    balance?: number;
    min_topup?: number;
    qris_topup?: QrisTopupData;
    topup_requests?: TopupRequestItem[];
    mutations?: {
        data: MutationItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
}

export default function BillingIndex({
    balance = 0,
    min_topup = 10000,
    qris_topup = {
        image: null,
        payload: null,
        merchant_name: 'WARIS TEKNOLOGI INDONESIA',
        merchant_city: 'JAKARTA',
        nmid: 'ID1020000012345',
        instructions:
            'Pindai QRIS resmi di atas menggunakan aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau E-Wallet (GoPay, OVO, DANA, ShopeePay).',
        base_svg: null,
        pending_dynamic_svg: null,
    },
    topup_requests = [],
    mutations = { data: [], current_page: 1, last_page: 1, total: 0 },
}: Props) {
    const [currentBalance, setCurrentBalance] = useState<number>(balance);
    const [isTopupModalOpen, setIsTopupModalOpen] = useState(false);
    const [uploadTarget, setUploadTarget] = useState<TopupRequestItem | null>(null);
    const [viewQrisTarget, setViewQrisTarget] = useState<TopupRequestItem | null>(null);
    const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
    const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [paidCelebration, setPaidCelebration] = useState<{
        invoice: string;
        amount: number;
    } | null>(null);
    const [cancelTarget, setCancelTarget] = useState<TopupRequestItem | null>(null);
    const [isCancelling, setIsCancelling] = useState<boolean>(false);
    const [qrDisplayMode, setQrDisplayMode] = useState<'dynamic' | 'poster'>('dynamic');
    const [secondsLeft, setSecondsLeft] = useState<number>(900); // 15 mins countdown
    const [isIdentifyQrisModalOpen, setIsIdentifyQrisModalOpen] = useState(false);

    const pendingTopup = topup_requests.find((t) => t.status === 'pending');

    useEffect(() => {
        setCurrentBalance(balance);
    }, [balance]);

    // Countdown Timer for Pending Topup
    useEffect(() => {
        if (!pendingTopup) return;
        const timer = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [pendingTopup]);

    // Auto-polling for pending topup status every 5 seconds
    useEffect(() => {
        if (!pendingTopup) return;

        const checkPending = async () => {
            try {
                const res = await fetch(`/dashboard/billing/topup/${pendingTopup.id}/status`);
                const data = await res.json();
                if (data.is_paid) {
                    setCurrentBalance(data.current_balance);
                    setPaidCelebration({
                        invoice: data.invoice_number,
                        amount: data.amount,
                    });
                    router.reload({ only: ['balance', 'topup_requests', 'mutations'] });
                }
            } catch {
                // Ignore network hiccups
            }
        };

        const pollInterval = setInterval(checkPending, 5000);
        return () => clearInterval(pollInterval);
    }, [pendingTopup]);

    const handleCheckLiveStatus = async () => {
        if (!pendingTopup) return;
        setIsCheckingStatus(true);
        setStatusMessage(null);

        try {
            const res = await fetch(`/dashboard/billing/topup/${pendingTopup.id}/status`);
            const data = await res.json();

            if (data.is_paid) {
                setCurrentBalance(data.current_balance);
                setPaidCelebration({
                    invoice: data.invoice_number,
                    amount: data.amount,
                });
                router.reload({ only: ['balance', 'topup_requests', 'mutations'] });
            } else {
                setStatusMessage('Pembayaran belum terdeteksi. Sistem terus memindai mutasi masuk...');
                setTimeout(() => setStatusMessage(null), 4000);
            }
        } catch {
            setStatusMessage('Gagal memeriksa status. Coba beberapa saat lagi.');
        } finally {
            setIsCheckingStatus(false);
        }
    };

    const { data, setData, post, processing, reset, errors } = useForm({
        amount: 50000,
        payment_method: 'qris',
    });

    const proofForm = useForm<{ proof_file: File | null }>({
        proof_file: null,
    });

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(id);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const handleConfirmCancel = () => {
        if (!cancelTarget) return;
        setIsCancelling(true);
        router.post(`/dashboard/billing/topup/${cancelTarget.id}/cancel`, {}, {
            preserveScroll: true,
            onFinish: () => {
                setIsCancelling(false);
                setCancelTarget(null);
            },
        });
    };

    const handleCreateTopup = (e: React.FormEvent) => {
        e.preventDefault();
        post('/dashboard/billing/topup', {
            onSuccess: () => {
                setIsTopupModalOpen(false);
                reset();
            },
        });
    };

    const handleUploadProof = (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadTarget) return;

        proofForm.post(`/dashboard/billing/topup/${uploadTarget.id}/proof`, {
            forceFormData: true,
            onSuccess: () => {
                setUploadTarget(null);
                proofForm.reset();
            },
        });
    };

    const formatTimer = (totalSeconds: number) => {
        const m = Math.floor(totalSeconds / 60);
        const s = totalSeconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const presets = [25000, 50000, 100000, 250000, 500000];

    return (
        <AppLayout
            title="Saldo Deposit & Billing QRIS"
            subtitle="Isi ulang saldo deposit prabayar untuk kuota generate QRIS Dinamis dan pantau mutasi pembukuan"
            headerAction={
                <div className="flex items-center gap-2">
                    <a
                        href="/companion"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-50 text-violet-700 hover:bg-violet-100 border border-violet-200 transition-colors"
                        title="Buka Companion untuk simulasi mutasi masuk"
                    >
                        <Zap className="size-3.5" />
                        <span>Buka Companion App</span>
                    </a>
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus className="size-4" />}
                        onClick={() => setIsTopupModalOpen(true)}
                    >
                        Topup Saldo
                    </Button>
                </div>
            }
        >
            <Head title="Saldo & Billing QRIS - WARIS" />

            {/* Celebratory Instant Paid Banner (Framer Motion) */}
            <AnimatePresence>
                {paidCelebration && (
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                        className="p-5 rounded-3xl bg-emerald-600 text-white shadow-xl space-y-2 relative"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-2xl bg-white/20 flex items-center justify-center">
                                    <CheckCircle2 className="size-6 text-white" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-base">
                                        Pembayaran QRIS Berhasil Diverifikasi Otomatis!
                                    </h4>
                                    <p className="text-xs text-emerald-100">
                                        Tiket #{paidCelebration.invoice} terkonfirmasi lunas. Saldo +Rp{' '}
                                        {Number(paidCelebration.amount || 0).toLocaleString('id-ID')} telah dikreditkan ke dompet Anda.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPaidCelebration(null)}
                                className="text-emerald-100 hover:text-white p-2 text-sm font-bold"
                            >
                                ✕
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Overview Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Balance Card */}
                <Card className="p-6 bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                Saldo Deposit Anda
                            </span>
                            <div className="p-2 rounded-xl bg-violet-50 text-violet-700">
                                <Wallet className="size-5" />
                            </div>
                        </div>
                        <motion.div
                            key={currentBalance}
                            initial={{ scale: 0.95, opacity: 0.8 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="mt-3 text-3xl font-extrabold font-mono text-slate-900 tabular-nums"
                        >
                            Rp {currentBalance.toLocaleString('id-ID')}
                        </motion.div>
                        <p className="mt-2 text-xs text-slate-500 leading-relaxed text-pretty">
                            Digunakan untuk memotong biaya flat setiap kali sistem mengenerate QRIS dinamis baru melalui REST API.
                        </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs text-slate-500 tabular-nums">
                            Min. Topup: Rp {min_topup.toLocaleString('id-ID')}
                        </span>
                        <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<Plus className="size-3.5" />}
                            onClick={() => setIsTopupModalOpen(true)}
                        >
                            Isi Saldo
                        </Button>
                    </div>
                </Card>

                {/* QRIS Topup Display: Dynamic QRIS (Pending) or Static Master QRIS */}
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="size-8 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                                <QrCode className="size-4" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    {pendingTopup
                                        ? `Tiket Topup Aktif #${pendingTopup.invoice_number}`
                                        : 'QRIS Resmi Deposit Saldo WARIS'}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    {pendingTopup
                                        ? 'Nominal otomatis terkunci (Tag 54) — scan langsung tanpa ketik nominal!'
                                        : 'Pindai langsung menggunakan m-Banking atau E-Wallet apa pun'}
                                </p>
                            </div>
                        </div>

                        {pendingTopup ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                                <Clock className="size-3 text-amber-600 animate-pulse" />
                                <span>Kedaluwarsa dalam {formatTimer(secondsLeft)}</span>
                            </div>
                        ) : (
                            <Badge variant="purple" size="sm">
                                Tanpa Transfer Bank
                            </Badge>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pt-1">
                        {/* QR Code Presentation Box with Framer Motion Scanner */}
                        <div className="sm:col-span-5 flex flex-col items-center justify-center">
                            {/* Mode toggle if poster image exists */}
                            {pendingTopup && qris_topup.image && (
                                <div className="flex items-center gap-1 mb-2.5 p-1 rounded-xl bg-slate-100 border border-slate-200 text-[11px] w-full max-w-[240px]">
                                    <button
                                        type="button"
                                        onClick={() => setQrDisplayMode('dynamic')}
                                        className={`flex-1 py-1 px-2 text-center rounded-lg font-semibold transition-all ${
                                            qrDisplayMode === 'dynamic'
                                                ? 'bg-white text-violet-700 shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        QR Dinamis
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setQrDisplayMode('poster')}
                                        className={`flex-1 py-1 px-2 text-center rounded-lg font-semibold transition-all ${
                                            qrDisplayMode === 'poster'
                                                ? 'bg-white text-violet-700 shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Poster Asli
                                    </button>
                                </div>
                            )}

                            <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
                                {/* 4 Viewfinder corners */}
                                <div className="absolute top-2 left-2 size-3.5 border-t-2 border-l-2 border-violet-600 rounded-tl-xs pointer-events-none" />
                                <div className="absolute top-2 right-2 size-3.5 border-t-2 border-r-2 border-violet-600 rounded-tr-xs pointer-events-none" />
                                <div className="absolute bottom-2 left-2 size-3.5 border-b-2 border-l-2 border-violet-600 rounded-bl-xs pointer-events-none" />
                                <div className="absolute bottom-2 right-2 size-3.5 border-b-2 border-r-2 border-violet-600 rounded-br-xs pointer-events-none" />

                                {/* Laser Scan Beam for pending ticket */}
                                {pendingTopup && (
                                    <motion.div
                                        className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-violet-600 to-transparent shadow-[0_0_12px_rgba(139,92,246,0.9)] z-20 pointer-events-none"
                                        animate={{ top: ['5%', '92%', '5%'] }}
                                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                                    />
                                )}

                                {pendingTopup && qrDisplayMode === 'dynamic' && qris_topup.pending_dynamic_svg ? (
                                    <img
                                        src={qris_topup.pending_dynamic_svg}
                                        alt="QRIS Dinamis Topup"
                                        className="size-40 object-contain"
                                    />
                                ) : qris_topup.image ? (
                                    <img
                                        src={qris_topup.image}
                                        alt="QRIS Resmi WARIS"
                                        className="size-40 object-contain"
                                    />
                                ) : qris_topup.base_svg ? (
                                    <img
                                        src={qris_topup.base_svg}
                                        alt="QRIS Resmi WARIS"
                                        className="size-40 object-contain"
                                    />
                                ) : (
                                    <div className="size-40 flex flex-col items-center justify-center text-slate-400 bg-slate-50 rounded-xl">
                                        <QrCode className="size-12 stroke-1" />
                                        <span className="text-[10px] mt-1 font-semibold text-slate-500">
                                            QRIS Resmi
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="mt-2 text-center text-[10px] space-y-0.5">
                                <span className="font-bold text-slate-800 block">
                                    {qris_topup.merchant_name}
                                </span>
                                <span className="text-slate-400 font-mono block">
                                    NMID: {qris_topup.nmid || 'ID1020000012345'}
                                </span>
                            </div>
                        </div>

                        {/* Ticket Details & Action Panel */}
                        <div className="sm:col-span-7 space-y-3 text-xs">
                            {pendingTopup ? (
                                <div className="p-4 rounded-xl bg-violet-50/80 border border-violet-200 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-violet-800 uppercase tracking-wider">
                                            Total Nominal Tagihan (Tag 54 Terkunci):
                                        </span>
                                        <Badge variant="purple" size="sm">
                                            EMVCo Dynamic
                                        </Badge>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="text-2xl font-black font-mono text-violet-900 tabular-nums">
                                            Rp {Number(pendingTopup.total_pay || pendingTopup.amount || 0).toLocaleString('id-ID')}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(String(pendingTopup.total_pay), 'topup-total')}
                                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-violet-200 text-violet-700 hover:bg-violet-100 transition-colors shadow-2xs inline-flex items-center gap-1"
                                        >
                                            {copiedIndex === 'topup-total' ? (
                                                <>
                                                    <Check className="size-3 text-emerald-600" />
                                                    <span>Tersalin!</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="size-3" />
                                                    <span>Salin Nominal</span>
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <div className="pt-1 flex flex-wrap items-center gap-2">
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleCheckLiveStatus}
                                            isLoading={isCheckingStatus}
                                            leftIcon={<RefreshCw className="size-3.5" />}
                                        >
                                            Cek Status Pembayaran
                                        </Button>

                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => setUploadTarget(pendingTopup)}
                                            leftIcon={<UploadCloud className="size-3.5" />}
                                        >
                                            Unggah Bukti Manual
                                        </Button>

                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => setIsIdentifyQrisModalOpen(true)}
                                            leftIcon={<Camera className="size-3.5 text-violet-600" />}
                                        >
                                            Identifikasi QRIS dari Foto
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setCancelTarget(pendingTopup)}
                                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                            leftIcon={<XCircle className="size-3.5" />}
                                        >
                                            Batalkan Transaksi
                                        </Button>
                                    </div>

                                    {statusMessage && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -5 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="text-[11px] text-violet-700 font-medium"
                                        >
                                            {statusMessage}
                                        </motion.div>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-semibold text-slate-500 uppercase">
                                                Nama Merchant Penerima:
                                            </span>
                                            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                                Resmi Bank Indonesia
                                            </span>
                                        </div>
                                        <span className="font-bold text-slate-900 block text-sm">
                                            {qris_topup.merchant_name}
                                        </span>
                                    </div>

                                    <p className="text-slate-600 leading-relaxed text-pretty text-[11px]">
                                        {qris_topup.instructions}
                                    </p>

                                    <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            leftIcon={<Camera className="size-3.5 text-violet-600" />}
                                            onClick={() => setIsIdentifyQrisModalOpen(true)}
                                        >
                                            Identifikasi QRIS dari Foto
                                        </Button>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            leftIcon={<Receipt className="size-3.5" />}
                                            onClick={() => setIsTopupModalOpen(true)}
                                        >
                                            Buat Tiket Topup Baru
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Supported Apps Strip */}
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
                                <ShieldCheck className="size-3 text-emerald-600" />
                                <span>Mendukung: BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA, ShopeePay</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Invoices Topup History */}
            <Card className="p-0 overflow-hidden bg-white border-slate-200 shadow-xs">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Riwayat Permintaan Topup
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Daftar tagihan deposit QRIS dan status verifikasi mutasi otomatis
                        </p>
                    </div>
                    <Badge variant="purple" size="sm">
                        Otomatisasi QRIS
                    </Badge>
                </div>

                {topup_requests.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                        Belum ada riwayat permintaan topup saldo.
                    </div>
                ) : (
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-xs border-collapse min-w-[940px]">
                            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">No. Invoice</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Nominal Pembayaran</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[80px]">Metode</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Bukti Bayar</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Status</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Tanggal</th>
                                    <th className="py-2.5 px-4 font-semibold text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {topup_requests.map((topup) => {
                                    const total = topup.total_pay || topup.amount;
                                    return (
                                        <tr key={topup.id} className="hover:bg-slate-50/75 transition-colors">
                                            <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {topup.invoice_number}
                                            </td>
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <div className="font-mono font-bold text-emerald-700 tabular-nums">
                                                    Rp {Number(total || 0).toLocaleString('id-ID')}
                                                </div>
                                                {topup.unique_code > 0 && (
                                                    <span className="text-[10px] text-slate-400 block font-mono">
                                                        (Kode unik: +Rp {topup.unique_code})
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <span className="font-mono font-semibold text-violet-700 bg-violet-50 px-2 py-0.5 rounded text-[11px] border border-violet-200">
                                                    QRIS
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                {topup.proof_file ? (
                                                    <a
                                                        href={topup.proof_file}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-violet-600 hover:text-violet-700 font-medium"
                                                    >
                                                        <span>Lihat Bukti</span>
                                                        <ExternalLink className="size-3" />
                                                    </a>
                                                ) : (
                                                    <span className="text-slate-400 italic">Otomatis / Belum upload</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4">
                                                {topup.status === 'pending' ? (
                                                    <Badge variant="warning" size="sm" dot>
                                                        Menunggu Pembayaran
                                                    </Badge>
                                                ) : topup.status === 'approved' ? (
                                                    <Badge variant="success" size="sm" dot>
                                                        Berhasil Masuk
                                                    </Badge>
                                                ) : topup.status === 'cancelled' ? (
                                                    <Badge variant="neutral" size="sm">
                                                        Dibatalkan
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="danger" size="sm">
                                                        Ditolak
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                                                {new Date(topup.created_at).toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                {topup.status === 'pending' && (
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            leftIcon={<Eye className="size-3.5" />}
                                                            onClick={() => setViewQrisTarget(topup)}
                                                        >
                                                            Lihat QRIS
                                                        </Button>
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            leftIcon={<UploadCloud className="size-3.5" />}
                                                            onClick={() => setUploadTarget(topup)}
                                                        >
                                                            Upload Bukti
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                                            leftIcon={<XCircle className="size-3.5" />}
                                                            onClick={() => setCancelTarget(topup)}
                                                        >
                                                            Batalkan
                                                        </Button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* Mutations Ledger Table */}
            <Card className="p-0 overflow-hidden bg-white border-slate-200 shadow-xs">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Buku Besar Mutasi Saldo
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Catatan debit dan kredit transaksi pemotongan fee generate QRIS
                        </p>
                    </div>
                </div>

                {mutations.data.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                        Belum ada mutasi pembukuan saldo.
                    </div>
                ) : (
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-xs border-collapse min-w-[880px]">
                            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Tipe</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Nominal</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Saldo Sebelum</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Saldo Akhir</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Keterangan</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[100px]">Waktu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {mutations.data.map((m) => {
                                    const isCredit = m.type === 'credit';
                                    return (
                                        <tr key={m.id} className="hover:bg-slate-50/75 transition-colors">
                                            <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <div className="inline-flex items-center gap-1.5 font-bold">
                                                    {isCredit ? (
                                                        <span className="p-1 rounded bg-emerald-50 text-emerald-600">
                                                            <ArrowDownLeft className="size-3.5" />
                                                        </span>
                                                    ) : (
                                                        <span className="p-1 rounded bg-rose-50 text-rose-600">
                                                            <ArrowUpRight className="size-3.5" />
                                                        </span>
                                                    )}
                                                    <span className={isCredit ? 'text-emerald-700' : 'text-slate-700'}>
                                                        {isCredit ? 'Deposit Masuk' : 'Potongan Fee'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 font-mono font-bold tabular-nums">
                                                <span className={isCredit ? 'text-emerald-600' : 'text-rose-600'}>
                                                    {isCredit ? '+' : '-'} Rp {Number(m.amount || 0).toLocaleString('id-ID')}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-mono text-slate-500 tabular-nums">
                                                Rp {Number(m.balance_before || 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                                                Rp {Number(m.balance_after || 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="py-3 px-4 text-slate-600">
                                                {m.description}
                                            </td>
                                            <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                                                {new Date(m.created_at).toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* Modal: Buat Permintaan Topup via QRIS */}
            <Modal
                isOpen={isTopupModalOpen}
                onClose={() => setIsTopupModalOpen(false)}
                title="Isi Saldo Deposit via QRIS"
                description="Pilih nominal deposit saldo yang Anda inginkan. Sistem akan secara otomatis mengunci nominal tagihan (EMVCo Tag 54) ke QRIS dinamis."
                maxWidth="md"
            >
                <form onSubmit={handleCreateTopup} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                            Pilih Nominal Cepat
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {presets.map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setData('amount', p)}
                                    className={`py-2 px-2 text-center rounded-xl border text-xs font-mono font-bold transition-colors ${
                                        data.amount === p
                                            ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {p >= 1000 ? `${p / 1000}k` : p}
                                </button>
                            ))}
                        </div>
                    </div>

                    <Input
                        type="number"
                        label="Atau Masukkan Nominal Kustom (Rp)"
                        value={data.amount}
                        onChange={(e) => setData('amount', Number(e.target.value))}
                        error={errors.amount}
                        min={min_topup}
                        step={1000}
                        required
                    />

                    <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 text-xs text-violet-900 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold">
                            <QrCode className="size-4 text-violet-600" />
                            <span>Metode Pembayaran: QRIS Otomatis (Tanpa Transfer Bank)</span>
                        </div>
                        <p className="text-slate-600 text-[11px] leading-relaxed">
                            Setelah tiket dibuat, QRIS dinamis dengan nominal pas akan langsung muncul. Anda dapat memindainya langsung dari BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA, atau ShopeePay.
                        </p>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setIsTopupModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            isLoading={processing}
                            leftIcon={<Receipt className="size-4" />}
                        >
                            Buat Tagihan QRIS
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal: Lihat QRIS Pembayaran Spesifik */}
            <Modal
                isOpen={!!viewQrisTarget}
                onClose={() => setViewQrisTarget(null)}
                title={`Pindai QRIS Pembayaran #${viewQrisTarget?.invoice_number}`}
                description="Buka aplikasi perbankan atau e-wallet Anda, lalu pindai QRIS di bawah ini untuk membayar deposit."
                maxWidth="sm"
            >
                <div className="space-y-4 text-center">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
                        <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                            {qris_topup.pending_dynamic_svg ? (
                                <img
                                    src={qris_topup.pending_dynamic_svg}
                                    alt="QRIS Dinamis"
                                    className="size-48 object-contain"
                                />
                            ) : qris_topup.image ? (
                                <img
                                    src={qris_topup.image}
                                    alt="QRIS Resmi"
                                    className="size-48 object-contain"
                                />
                            ) : qris_topup.base_svg ? (
                                <img
                                    src={qris_topup.base_svg}
                                    alt="QRIS Resmi"
                                    className="size-48 object-contain"
                                />
                            ) : (
                                <QrCode className="size-44 text-slate-800" />
                            )}
                        </div>

                        <div className="mt-3 text-xs space-y-0.5">
                            <span className="font-bold text-slate-900 block">
                                {qris_topup.merchant_name}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono block">
                                NMID: {qris_topup.nmid || 'ID1020000012345'}
                            </span>
                        </div>
                    </div>

                    <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 space-y-1 text-left">
                        <span className="text-[10px] uppercase font-bold text-violet-800 block">
                            Total yang Wajib Dibayar:
                        </span>
                        <div className="flex items-center justify-between">
                            <span className="text-xl font-bold font-mono text-violet-900">
                                Rp {(viewQrisTarget?.total_pay || viewQrisTarget?.amount || 0).toLocaleString('id-ID')}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    handleCopy(
                                        String(viewQrisTarget?.total_pay || viewQrisTarget?.amount || 0),
                                        'modal-total'
                                    )
                                }
                                className="text-xs text-violet-700 hover:text-violet-800 font-semibold inline-flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-violet-200 shadow-2xs"
                            >
                                {copiedIndex === 'modal-total' ? (
                                    <>
                                        <Check className="size-3 text-emerald-600" />
                                        <span>Tersalin</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="size-3" />
                                        <span>Salin Nominal</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <Button
                            variant="secondary"
                            size="md"
                            onClick={() => setViewQrisTarget(null)}
                        >
                            Tutup
                        </Button>
                        <Button
                            variant="primary"
                            size="md"
                            leftIcon={<UploadCloud className="size-4" />}
                            onClick={() => {
                                const target = viewQrisTarget;
                                setViewQrisTarget(null);
                                setUploadTarget(target);
                            }}
                        >
                            Unggah Bukti Bayar
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Modal: Unggah Bukti Pembayaran QRIS */}
            <Modal
                isOpen={!!uploadTarget}
                onClose={() => setUploadTarget(null)}
                title={`Unggah Bukti Pembayaran QRIS #${uploadTarget?.invoice_number}`}
                description={`Total tagihan: Rp ${(uploadTarget?.total_pay || uploadTarget?.amount || 0).toLocaleString('id-ID')}. Unggah foto atau screenshot struk mutasi pembayaran QRIS Anda.`}
                maxWidth="md"
            >
                <form onSubmit={handleUploadProof} className="space-y-4">
                    <QrisPhotoUploader
                        title="Pilih / Tarik Foto Struk Pembayaran"
                        subtitle="Unggah foto struk transaksi atau screenshot m-banking/e-wallet Anda. Sistem akan memindai dan memeriksa bukti secara otomatis."
                        apiUrl="/dashboard/billing/decode-qris"
                        onDetected={(_data, file) => {
                            if (file) {
                                proofForm.setData('proof_file', file);
                            }
                        }}
                    />

                    {proofForm.data.proof_file && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                            <span className="font-semibold truncate">
                                Foto Struk Terpilih: {(proofForm.data.proof_file as any).name}
                            </span>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setUploadTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            disabled={!proofForm.data.proof_file}
                            isLoading={proofForm.processing}
                            leftIcon={<UploadCloud className="size-4" />}
                        >
                            Kirim Bukti Pembayaran
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal: Pindai & Identifikasi QRIS dari Foto */}
            <Modal
                isOpen={isIdentifyQrisModalOpen}
                onClose={() => setIsIdentifyQrisModalOpen(false)}
                title="Pindai & Identifikasi QRIS dari Foto"
                description="Unggah foto/screenshot QRIS untuk memeriksa keaslian, nama merchant penerima, NMID, dan spesifikasi EMVCo secara instan."
                maxWidth="md"
            >
                <div className="space-y-4">
                    <QrisPhotoUploader
                        apiUrl="/dashboard/billing/decode-qris"
                        title="Pindai Foto / Screenshot QRIS"
                        subtitle="Pilih foto barcode cetak kasir atau screenshot pembayaran m-banking. Sistem akan membaca dan mengidentifikasi data QRIS secara otomatis."
                        onDetected={(detected) => {
                            // Instant feedback provided inside the uploader
                        }}
                    />

                    <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setIsIdentifyQrisModalOpen(false)}
                        >
                            Tutup
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Modal: Konfirmasi Pembatalan Transaksi */}
            <Modal
                isOpen={!!cancelTarget}
                onClose={() => !isCancelling && setCancelTarget(null)}
                title="Batalkan Transaksi Topup"
                description="Pastikan Anda belum melakukan transfer pembayaran sebelum membatalkan tiket ini."
                maxWidth="sm"
            >
                {cancelTarget && (
                    <div className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                            <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
                            <div className="text-xs text-amber-900 space-y-1">
                                <p className="font-semibold">
                                    Batalkan tiket #{cancelTarget.invoice_number}?
                                </p>
                                <p className="text-amber-800 text-[11px] leading-relaxed">
                                    Total tagihan: <span className="font-mono font-bold">Rp {(cancelTarget.total_pay || cancelTarget.amount).toLocaleString('id-ID')}</span>. QRIS dinamis untuk tagihan ini akan dinonaktifkan. Anda dapat membuat tagihan baru kapan saja.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                            <Button
                                type="button"
                                variant="secondary"
                                size="md"
                                onClick={() => setCancelTarget(null)}
                                disabled={isCancelling}
                            >
                                Kembali
                            </Button>
                            <Button
                                type="button"
                                variant="danger"
                                size="md"
                                onClick={handleConfirmCancel}
                                isLoading={isCancelling}
                                leftIcon={<XCircle className="size-4" />}
                            >
                                Ya, Batalkan Transaksi
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
