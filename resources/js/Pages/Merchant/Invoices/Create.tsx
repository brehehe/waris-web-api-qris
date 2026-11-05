import React, { useState, useEffect } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import AppLayout from '../../../Layouts/AppLayout';
import { Card } from '../../../Components/ui/Card';
import { Button } from '../../../Components/ui/Button';
import { Badge } from '../../../Components/ui/Badge';
import { Input } from '../../../Components/ui/Input';
import { Modal } from '../../../Components/ui/Modal';
import {
    Receipt,
    Plus,
    QrCode,
    Sparkles,
    Wallet,
    ArrowRight,
    Copy,
    Check,
    Eye,
    Clock,
    CheckCircle2,
    Share2,
    Download,
    RefreshCw
} from 'lucide-react';

interface ActiveQrisItem {
    id: string;
    qris_code: string;
    label: string;
    merchant_name: string;
}

interface InvoiceItem {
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
    balance: number;
    fee: number;
    active_qris_list: ActiveQrisItem[];
    recent_invoices: InvoiceItem[];
}

export default function CreateInvoice({
    balance = 0,
    fee = 100,
    active_qris_list = [],
    recent_invoices = [],
}: Props) {
    const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);
    const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        amount: 50000,
        reference_id: '',
        qris_code: active_qris_list[0]?.qris_code || 'random',
        customer_name: '',
        notes: '',
    });

    const presets = [1, 10000, 25000, 50000, 100000];

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/dashboard/invoices', {
            onSuccess: () => {
                reset('reference_id', 'customer_name', 'notes');
            },
        });
    };

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(id);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    // Auto-poll status when there are pending invoices
    useEffect(() => {
        const hasPending = recent_invoices.some((inv) => inv.status === 'pending');
        if (!hasPending) return;

        const interval = setInterval(() => {
            router.reload({
                only: ['recent_invoices', 'balance'],
            });
        }, 4000);

        return () => clearInterval(interval);
    }, [recent_invoices]);

    // Keep modal state synced with real-time status changes
    useEffect(() => {
        if (!selectedInvoice) return;
        const updated = recent_invoices.find((i) => i.id === selectedInvoice.id);
        if (updated && updated.status !== selectedInvoice.status) {
            setSelectedInvoice(updated);
        }
    }, [recent_invoices, selectedInvoice]);

    return (
        <AppLayout
            title="Buat Tagihan QRIS Dinamis"
            subtitle="Buat tagihan instan dengan nominal terkunci (EMVCo Tag 54). Pelanggan tinggal scan tanpa perlu ketik nominal."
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
            <Head title="Buat Tagihan QRIS - WARIS" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Kolom Kiri: Form Buat Tagihan */}
                <div className="lg:col-span-5">
                    <Card className="p-6 bg-white border border-slate-200 shadow-xs space-y-5">
                        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                            <div className="size-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200">
                                <Receipt className="size-4.5" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-sm">
                                    Formulir Tagihan Baru
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Kunci nominal transaksi presisi tanpa potongan MDR
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Pilih Nominal Cepat
                                </label>
                                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                    {presets.map((p) => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setData('amount', p)}
                                            className={`py-2 text-center rounded-xl border text-xs font-mono font-bold transition-all ${data.amount === p
                                                    ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                                                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                                                }`}
                                        >
                                            {p >= 1000 ? `${p / 1000}k` : `Rp ${p}`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Nominal Pembayaran (Rp) <span className="text-rose-500">*</span>
                                </label>
                                <Input
                                    type="number"
                                    min={1}
                                    step={1}
                                    placeholder="Contoh: 1 atau 50000"
                                    className="font-mono text-base font-bold text-slate-900"
                                    value={data.amount === 0 ? '' : data.amount}
                                    onChange={(e) => setData('amount', e.target.value === '' ? ('' as any) : Number(e.target.value))}
                                    error={errors.amount}
                                    required
                                />
                                <span className="text-[11px] text-slate-400 mt-1 block">
                                    Mendukung nominal mulai dari <strong className="text-violet-600 font-semibold">Rp 1</strong>. Nominal ini akan otomatis terkunci di aplikasi m-Banking / e-Wallet pembeli.
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Pilih QRIS Toko
                                </label>
                                <select
                                    value={data.qris_code}
                                    onChange={(e) => setData('qris_code', e.target.value)}
                                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                                >
                                    <option value="random">Rotasi Otomatis (Rekomendasi)</option>
                                    {active_qris_list.map((q) => (
                                        <option key={q.id} value={q.qris_code}>
                                            {q.label} ({q.qris_code})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    No. Referensi / Invoice (Opsional)
                                </label>
                                <Input
                                    placeholder="Biarkan kosong untuk auto-generate"
                                    className="font-mono text-xs uppercase"
                                    value={data.reference_id}
                                    onChange={(e) => setData('reference_id', e.target.value.toUpperCase())}
                                    error={errors.reference_id}
                                />
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                                <span className="text-slate-600 font-medium">Biaya Potong Saldo:</span>
                                <span className="font-mono font-bold text-violet-700">
                                    Rp {fee.toLocaleString('id-ID')} (Flat)
                                </span>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                size="md"
                                className="w-full"
                                isLoading={processing}
                                leftIcon={<Sparkles className="size-4" />}
                            >
                                Generate QRIS Tagihan
                            </Button>
                        </form>
                    </Card>
                </div>

                {/* Kolom Kanan: Tagihan Terbaru */}
                <div className="lg:col-span-7">
                    <Card className="p-0 bg-white border border-slate-200 shadow-xs overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-sm">
                                    Riwayat Tagihan Terbaru
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Daftar QRIS dinamis yang siap dipindai oleh pelanggan Anda
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => router.reload({ only: ['recent_invoices', 'balance'] })}
                                    leftIcon={<RefreshCw className="size-3" />}
                                    className="text-xs h-7 px-2.5"
                                >
                                    Segarkan
                                </Button>
                                <Badge variant="purple" size="sm">
                                    {recent_invoices.length} Tagihan
                                </Badge>
                            </div>
                        </div>

                        {recent_invoices.length === 0 ? (
                            <div className="p-10 text-center text-xs text-slate-400 space-y-2">
                                <Receipt className="size-10 mx-auto text-slate-300 stroke-1" />
                                <p>Belum ada tagihan QRIS yang dibuat.</p>
                                <p className="text-[11px] text-slate-400">
                                    Gunakan formulir di sebelah kiri untuk membuat tagihan baru.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto w-full">
                                <table className="w-full text-left text-xs border-collapse min-w-[620px]">
                                    <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                        <tr>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[150px]">No. Invoice</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[120px]">Nominal</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[100px]">Status</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Waktu</th>
                                            <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap min-w-[80px]">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700">
                                        {recent_invoices.map((inv) => (
                                            <tr key={inv.id} className="hover:bg-slate-50/75 transition-colors">
                                                <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    <span className="font-mono font-bold text-slate-900 block break-all">
                                                        {inv.reference_id}
                                                    </span>
                                                    {inv.customer_qris && (
                                                        <span className="text-[10px] text-slate-400 block font-mono break-words">
                                                            {inv.customer_qris.label}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    Rp {Number(inv.amount).toLocaleString('id-ID')}
                                                </td>
                                                <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    {inv.status === 'paid' ? (
                                                        <Badge variant="success" size="sm" dot>
                                                            Lunas
                                                        </Badge>
                                                    ) : inv.status === 'pending' ? (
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
                                                    {new Date(inv.created_at).toLocaleTimeString('id-ID', {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            leftIcon={<Eye className="size-3.5" />}
                                                            onClick={() => setSelectedInvoice(inv)}
                                                        >
                                                            Lihat QRIS
                                                        </Button>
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
            </div>

            {/* Modal: Tampilkan QRIS Tagihan */}
            <Modal
                isOpen={!!selectedInvoice}
                onClose={() => setSelectedInvoice(null)}
                title={`QRIS Tagihan #${selectedInvoice?.reference_id}`}
                description="Pindai QRIS ini menggunakan aplikasi m-Banking atau e-Wallet apa pun. Nominal terkunci otomatis."
                maxWidth="sm"
            >
                {selectedInvoice && (
                    <div className="space-y-4 text-center">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
                            <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs relative">
                                <img
                                    src={selectedInvoice.qr_image_path || (selectedInvoice.dynamic_payload ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedInvoice.dynamic_payload)}` : '')}
                                    alt="QRIS Tagihan"
                                    className="size-48 object-contain"
                                    onError={(e) => {
                                        if (selectedInvoice.dynamic_payload) {
                                            const fallback = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedInvoice.dynamic_payload)}`;
                                            if (e.currentTarget.src !== fallback) {
                                                e.currentTarget.src = fallback;
                                            }
                                        }
                                    }}
                                />
                            </div>
                            <span className="text-[11px] font-mono font-bold text-violet-700 mt-2 block">
                                EMVCo Dynamic Tag 54 Terkunci
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-between text-left">
                            <div>
                                <span className="text-[10px] uppercase font-bold text-violet-700 block">
                                    Total Tagihan:
                                </span>
                                <span className="text-xl font-black font-mono text-violet-900">
                                    Rp {Number(selectedInvoice.amount).toLocaleString('id-ID')}
                                </span>
                            </div>
                            <Badge variant={selectedInvoice.status === 'paid' ? 'success' : 'warning'} size="sm">
                                {selectedInvoice.status === 'paid' ? 'LUNAS' : 'MENUNGGU BAYAR'}
                            </Badge>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                            <Button
                                variant="secondary"
                                size="md"
                                onClick={() => setSelectedInvoice(null)}
                            >
                                Tutup
                            </Button>
                            <a
                                href={selectedInvoice.qr_image_path || (selectedInvoice.dynamic_payload ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedInvoice.dynamic_payload)}` : '#')}
                                download={`QRIS-${selectedInvoice.reference_id}.svg`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow-xs transition-colors"
                            >
                                <Download className="size-4" />
                                <span>Unduh Barcode</span>
                            </a>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}

