import React, { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import {
    QrCode,
    CheckCircle2,
    ShieldCheck,
    Clock,
    Store,
    RefreshCw,
    Copy,
    Check
} from 'lucide-react';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';

interface Props {
    reference_id: string;
    amount: number;
    status: 'pending' | 'paid' | 'expired';
    is_paid: boolean;
    paid_at: string | null;
    merchant_name: string;
    merchant_city: string;
    qr_svg: string;
    created_at: string;
}

export default function PublicPay({
    reference_id,
    amount,
    status: initialStatus,
    is_paid: initialIsPaid,
    paid_at: initialPaidAt,
    merchant_name = 'WARIS MERCHANT',
    merchant_city = 'INDONESIA',
    qr_svg,
}: Props) {
    const [isPaid, setIsPaid] = useState<boolean>(initialIsPaid);
    const [paidAt, setPaidAt] = useState<string | null>(initialPaidAt);
    const [isChecking, setIsChecking] = useState<boolean>(false);
    const [copied, setCopied] = useState<boolean>(false);

    // Auto-polling every 3.5 seconds
    useEffect(() => {
        if (isPaid) return;

        const interval = setInterval(async () => {
            try {
                const res = await fetch(`/pay/${reference_id}/status`);
                const data = await res.json();
                if (data.is_paid) {
                    setIsPaid(true);
                    setPaidAt(data.paid_at);
                }
            } catch {
                // ignore
            }
        }, 3500);

        return () => clearInterval(interval);
    }, [isPaid, reference_id]);

    const handleManualCheck = async () => {
        setIsChecking(true);
        try {
            const res = await fetch(`/pay/${reference_id}/status`);
            const data = await res.json();
            if (data.is_paid) {
                setIsPaid(true);
                setPaidAt(data.paid_at);
            }
        } finally {
            setIsChecking(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(String(amount));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="min-h-dvh bg-slate-100 flex flex-col justify-between p-4 sm:p-6 font-sans antialiased text-slate-900 selection:bg-violet-600 selection:text-white">
            <Head title={`Bayar Rp ${amount.toLocaleString('id-ID')} - ${merchant_name}`} />

            {/* Header */}
            <div className="max-w-md mx-auto w-full flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                    <img
                        src="/images/waris-logo.jpg"
                        alt="WARIS"
                        className="size-7 rounded-lg object-cover border border-slate-200 shadow-xs"
                    />
                    <span className="font-display font-bold text-slate-800 text-sm tracking-tight">
                        WARIS Checkout
                    </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    <ShieldCheck className="size-3.5" />
                    <span>EMVCo Verified</span>
                </div>
            </div>

            {/* Main Card */}
            <div className="max-w-md mx-auto w-full my-auto">
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl space-y-5"
                >
                    {isPaid ? (
                        /* Success Paid State */
                        <div className="py-6 text-center space-y-4">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                                className="size-18 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-md"
                            >
                                <CheckCircle2 className="size-10" />
                            </motion.div>

                            <div>
                                <h2 className="font-display font-bold text-slate-900 text-xl">
                                    Pembayaran Berhasil!
                                </h2>
                                <p className="text-xs text-slate-500 mt-1">
                                    Transaksi telah diverifikasi otomatis oleh sistem toko
                                </p>
                            </div>

                            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="text-emerald-800">No. Tagihan:</span>
                                    <span className="font-mono font-bold text-emerald-950">{reference_id}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-emerald-800">Nominal Lunas:</span>
                                    <span className="font-mono font-bold text-emerald-950 text-base">
                                        Rp {amount.toLocaleString('id-ID')}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-emerald-800">Waktu Bayar:</span>
                                    <span className="font-mono text-emerald-900">
                                        {paidAt ? new Date(paidAt).toLocaleTimeString('id-ID') : 'Baru saja'}
                                    </span>
                                </div>
                            </div>

                            <span className="text-[11px] text-slate-400 block">
                                Anda dapat menutup halaman ini sekarang.
                            </span>
                        </div>
                    ) : (
                        /* Unpaid State with Live QRIS and Laser Scanner */
                        <>
                            {/* Merchant Header */}
                            <div className="text-center space-y-1 pb-2 border-b border-slate-100">
                                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                                    Pembayaran Kepada Toko:
                                </span>
                                <h2 className="font-display font-black text-slate-900 text-base sm:text-lg">
                                    {merchant_name}
                                </h2>
                                <span className="text-[11px] text-slate-500 block">
                                    {merchant_city} • Ref: <span className="font-mono">{reference_id}</span>
                                </span>
                            </div>

                            {/* Amount Locked Box */}
                            <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200 text-center space-y-1">
                                <span className="text-[10px] font-semibold text-violet-800 uppercase tracking-wider block">
                                    Total Tagihan (Nominal Terkunci Tag 54)
                                </span>
                                <div className="text-3xl font-black font-mono text-violet-900 tracking-tight">
                                    Rp {amount.toLocaleString('id-ID')}
                                </div>
                            </div>

                            {/* QR Code Presentation Box with Laser Scanner */}
                            <div className="flex flex-col items-center justify-center pt-1">
                                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
                                    {/* Viewfinder brackets */}
                                    <div className="absolute top-2 left-2 size-3.5 border-t-2 border-l-2 border-violet-600 rounded-tl-xs pointer-events-none" />
                                    <div className="absolute top-2 right-2 size-3.5 border-t-2 border-r-2 border-violet-600 rounded-tr-xs pointer-events-none" />
                                    <div className="absolute bottom-2 left-2 size-3.5 border-b-2 border-l-2 border-violet-600 rounded-bl-xs pointer-events-none" />
                                    <div className="absolute bottom-2 right-2 size-3.5 border-b-2 border-r-2 border-violet-600 rounded-br-xs pointer-events-none" />

                                    {/* Laser scan animation */}
                                    <motion.div
                                        className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-violet-600 to-transparent shadow-[0_0_12px_rgba(139,92,246,0.9)] z-20 pointer-events-none"
                                        animate={{ top: ['5%', '92%', '5%'] }}
                                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                                    />

                                    <img
                                        src={qr_svg}
                                        alt="QRIS Dinamis Tagihan"
                                        className="size-52 object-contain"
                                    />
                                </div>

                                <div className="mt-2 text-center text-[10px] text-slate-400 font-medium">
                                    Buka BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA, atau ShopeePay lalu pindai barcode di atas
                                </div>
                            </div>

                            {/* Check Status Button */}
                            <Button
                                variant="secondary"
                                size="md"
                                className="w-full text-xs font-semibold"
                                onClick={handleManualCheck}
                                isLoading={isChecking}
                                leftIcon={<RefreshCw className="size-3.5" />}
                            >
                                Cek Status Pembayaran
                            </Button>
                        </>
                    )}
                </motion.div>
            </div>

            {/* Footer */}
            <div className="max-w-md mx-auto w-full text-center pt-3 text-[11px] text-slate-400">
                Didukung oleh teknologi gateway <span className="font-semibold text-slate-600">WARIS</span> • Pembayaran Aman & Instan
            </div>
        </div>
    );
}

