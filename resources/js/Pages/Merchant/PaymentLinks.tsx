import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import {
    Link2,
    Plus,
    Copy,
    Check,
    ExternalLink,
    Share2,
    Wallet,
    Sparkles,
    Eye,
    QrCode
} from 'lucide-react';

interface ActiveQrisItem {
    id: string;
    qris_code: string;
    label: string;
}

interface PaymentLinkItem {
    id: string;
    reference_id: string;
    amount: number;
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
    links: {
        data: PaymentLinkItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    app_base_url: string;
}

export default function PaymentLinks({
    balance = 0,
    fee = 100,
    active_qris_list = [],
    links = { data: [], current_page: 1, last_page: 1, total: 0 },
    app_base_url = '',
}: Props) {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedLink, setSelectedLink] = useState<PaymentLinkItem | null>(null);
    const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        title: '',
        amount: 50000,
        qris_code: active_qris_list[0]?.qris_code || 'random',
    });

    const handleCreateLink = (e: React.FormEvent) => {
        e.preventDefault();
        post('/dashboard/payment-links', {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                reset('title');
            },
        });
    };

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(id);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const presets = [1, 10000, 25000, 50000, 100000];

    return (
        <AppLayout
            title="Link Bayar QRIS Dinamis"
            subtitle="Buat dan bagikan tautan pembayaran online mandiri langsung ke pembeli via WhatsApp, Instagram, atau SMS"
            headerAction={
                <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="size-4" />}
                    onClick={() => setIsCreateModalOpen(true)}
                >
                    Buat Link Bayar
                </Button>
            }
        >
            <Head title="Link Bayar - WARIS" />

            <div className="space-y-5">
                {/* Intro Card */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                        <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80 shrink-0">
                            <Link2 className="size-5" />
                        </div>
                        <div>
                            <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                                Pembayaran Mandiri via URL Singkat
                            </h4>
                            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                Cukup kirimkan link ke pembeli. Saat dibuka, halaman otomatis menampilkan QRIS dinamis terkunci dan statusnya langsung ter-update otomatis saat dana masuk.
                            </p>
                        </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-medium">Biaya per link:</span>
                        <Badge variant="purple" size="md">
                            Rp {fee} Flat
                        </Badge>
                    </div>
                </div>

                {/* Table of Links */}
                <Card className="p-0 bg-white border border-slate-200 shadow-xs overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 className="font-display font-bold text-slate-900 text-sm">
                                Daftar Link Bayar
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Total {links.total} tautan pembayaran telah dibuat
                            </p>
                        </div>
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Plus className="size-3.5" />}
                            onClick={() => setIsCreateModalOpen(true)}
                        >
                            Tambah Link
                        </Button>
                    </div>

                    {links.data.length === 0 ? (
                        <div className="p-10 text-center text-xs text-slate-400 space-y-2">
                            <Link2 className="size-10 mx-auto text-slate-300 stroke-1" />
                            <p>Belum ada link bayar yang dibuat.</p>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setIsCreateModalOpen(true)}
                            >
                                Buat Link Bayar Pertama
                            </Button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-left text-xs border-collapse min-w-[900px]">
                                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                    <tr>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[140px]">Kode Link</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[130px]">Nominal</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[220px]">URL Pembayaran</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Status</th>
                                        <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Dibuat</th>
                                        <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap min-w-[90px]">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {links.data.map((item) => {
                                        const publicUrl = `${app_base_url}/pay/${item.reference_id}`;
                                        const waText = encodeURIComponent(
                                            `Halo! Silakan selesaikan pembayaran sebesar Rp ${Number(item.amount).toLocaleString('id-ID')} melalui QRIS di tautan berikut:\n${publicUrl}`
                                        );

                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                                                <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    {item.reference_id}
                                                </td>
                                                <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    Rp {Number(item.amount).toLocaleString('id-ID')}
                                                </td>
                                                <td className="py-3 px-4 font-mono text-slate-600 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    <div className="flex items-center gap-1.5 max-w-xs">
                                                        <span className="break-all">{publicUrl}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(publicUrl, item.id)}
                                                            className="text-violet-600 hover:text-violet-700 p-1 rounded hover:bg-violet-50 transition-colors shrink-0"
                                                            title="Salin Link"
                                                        >
                                                            {copiedIndex === item.id ? (
                                                                <Check className="size-3.5 text-emerald-600" />
                                                            ) : (
                                                                <Copy className="size-3.5" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4">
                                                    {item.status === 'paid' ? (
                                                        <Badge variant="success" size="sm" dot>
                                                            Lunas
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="warning" size="sm" dot>
                                                            Aktif / Menunggu
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                                                    {new Date(item.created_at).toLocaleDateString('id-ID', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: 'numeric',
                                                    })}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <a
                                                            href={`https://wa.me/?text=${waText}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors"
                                                            title="Bagikan ke WhatsApp"
                                                        >
                                                            <Share2 className="size-3.5" />
                                                            <span className="hidden sm:inline">WhatsApp</span>
                                                        </a>
                                                        <a
                                                            href={publicUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                                                            title="Buka Halaman Bayar"
                                                        >
                                                            <ExternalLink className="size-3.5" />
                                                            <span className="hidden sm:inline">Buka</span>
                                                        </a>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal: Buat Link Bayar Baru */}
            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                title="Buat Link Bayar Baru"
                description="Tentukan nominal tagihan. Sistem akan mengunci nominal tersebut dan menghasilkan URL pembayaran siap kirim."
                maxWidth="sm"
            >
                <form onSubmit={handleCreateLink} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Judul Pembayaran <span className="text-rose-500">*</span>
                        </label>
                        <Input
                            placeholder="Contoh: Tagihan WiFi Bulan Ini"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            error={errors.title}
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Pilih Nominal Cepat
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                            {presets.map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setData('amount', p)}
                                    className={`py-1.5 text-center rounded-xl border text-xs font-mono font-bold transition-all ${
                                        data.amount === p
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
                            Nominal (Rp) <span className="text-rose-500">*</span>
                        </label>
                        <Input
                            type="number"
                            min={1}
                            value={data.amount}
                            onChange={(e) => setData('amount', Number(e.target.value))}
                            error={errors.amount}
                            className="font-mono text-base font-bold"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Pilih QRIS Toko
                        </label>
                        <select
                            value={data.qris_code}
                            onChange={(e) => setData('qris_code', e.target.value)}
                            className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:border-violet-500"
                        >
                            <option value="random">Rotasi Otomatis (Rekomendasi)</option>
                            {active_qris_list.map((q) => (
                                <option key={q.id} value={q.qris_code}>
                                    {q.label} ({q.qris_code})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">Biaya Potong Saldo:</span>
                        <span className="font-mono font-bold text-violet-700">
                            Rp {fee} (Flat)
                        </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setIsCreateModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            isLoading={processing}
                            leftIcon={<Sparkles className="size-4" />}
                        >
                            Buat Link Bayar
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}

