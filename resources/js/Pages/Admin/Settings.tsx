import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Input } from '../../Components/ui/Input';
import { Badge } from '../../Components/ui/Badge';
import {
    Save,
    QrCode,
    UploadCloud,
    Trash2,
    ShieldCheck,
    Coins,
    CheckCircle2,
    Sparkles,
    Image as ImageIcon,
    FileText,
    Info,
} from 'lucide-react';

interface BankAccount {
    bank: string;
    account_number: string;
    account_holder: string;
}

interface Props {
    default_fee: number;
    min_topup: number;
    bank_accounts?: BankAccount[];
    qris_topup_image?: string | null;
    qris_topup_payload?: string | null;
    qris_topup_merchant_name?: string;
    qris_topup_merchant_city?: string;
    qris_topup_nmid?: string;
    qris_topup_instructions?: string;
    qris_svg_preview?: string | null;
}

export default function AdminSettings({
    default_fee,
    min_topup,
    bank_accounts: initialAccounts = [],
    qris_topup_image = null,
    qris_topup_payload = '',
    qris_topup_merchant_name = 'WARIS TEKNOLOGI INDONESIA',
    qris_topup_merchant_city = 'JAKARTA',
    qris_topup_nmid = 'ID1020000012345',
    qris_topup_instructions = '',
    qris_svg_preview = null,
}: Props) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(qris_topup_image);

    const { data, setData, post, processing, errors } = useForm<{
        default_fee: number;
        min_topup: number;
        bank_accounts: BankAccount[];
        qris_image: File | null;
        remove_qris_image: boolean;
        qris_topup_payload: string;
        qris_topup_merchant_name: string;
        qris_topup_merchant_city: string;
        qris_topup_nmid: string;
        qris_topup_instructions: string;
    }>({
        default_fee: default_fee,
        min_topup: min_topup,
        bank_accounts: initialAccounts,
        qris_image: null,
        remove_qris_image: false,
        qris_topup_payload: qris_topup_payload || '',
        qris_topup_merchant_name: qris_topup_merchant_name || 'WARIS TEKNOLOGI INDONESIA',
        qris_topup_merchant_city: qris_topup_merchant_city || 'JAKARTA',
        qris_topup_nmid: qris_topup_nmid || 'ID1020000012345',
        qris_topup_instructions:
            qris_topup_instructions ||
            'Pindai QRIS resmi di atas menggunakan aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau E-Wallet (GoPay, OVO, DANA, ShopeePay). Pastikan nominal pembayaran sesuai dengan tiket tagihan deposit.',
    });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setData('qris_image', file);
            setData('remove_qris_image', false);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleRemoveImage = () => {
        setData('qris_image', null);
        setData('remove_qris_image', true);
        setPreviewUrl(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/settings', {
            forceFormData: true,
        });
    };

    return (
        <AdminLayout
            title="Pengaturan Gateway & QRIS Topup"
            subtitle="Konfigurasi tarif fee generate QRIS, batas minimal deposit, dan QRIS resmi penerima saldo topup merchant"
        >
            <Head title="Pengaturan Sistem & QRIS Topup - WARIS Admin" />

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Notice Topup Menggunakan QRIS */}
                <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200 flex items-start gap-3.5">
                    <div className="size-8 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles className="size-4" />
                    </div>
                    <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                                Sistem Topup Berbasis QRIS (Tanpa Transfer Bank)
                            </span>
                            <Badge variant="purple" size="sm">
                                100% QRIS Nasional
                            </Badge>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-pretty">
                            Merchant mengisi saldo dengan memindai QRIS resmi yang Anda unggah di bawah ini menggunakan BCA Mobile, Livin Mandiri, BRImo, GoPay, OVO, DANA, atau ShopeePay. Tanpa repot membuka nomor rekening bank konvensional.
                        </p>
                    </div>
                </div>

                {/* 1. Tarif Fee & Batas Minimal Topup */}
                <Card className="p-6 bg-white border border-slate-200 shadow-xs space-y-6">
                    <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                        <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80">
                            <Coins className="size-5" />
                        </div>
                        <div>
                            <h3 className="font-display font-bold text-slate-900 text-base">
                                Tarif Transaksi & Batas Minimal Topup
                            </h3>
                            <p className="text-xs text-slate-500">
                                Parameter tarif global yang diberlakukan kepada seluruh merchant di platform WARIS
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Default Platform Fee */}
                        <div className="space-y-2 p-4 rounded-xl bg-slate-50/70 border border-slate-200/70">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-800">
                                    Tarif Default Fee per Generate (Rp)
                                </label>
                                <span className="text-[11px] font-mono font-bold text-violet-700">
                                    Rp {Number(data.default_fee).toLocaleString('id-ID')} / trx
                                </span>
                            </div>
                            <Input
                                type="number"
                                value={data.default_fee}
                                onChange={(e) => setData('default_fee', Number(e.target.value))}
                                error={errors.default_fee}
                                min={0}
                                max={5000}
                                step={1}
                                required
                            />
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                                Biaya flat yang langsung dipotong otomatis dari saldo dompet merchant setiap kali request API konversi QRIS statis ke dinamis berhasil.
                            </p>
                        </div>

                        {/* Minimum Topup */}
                        <div className="space-y-2 p-4 rounded-xl bg-slate-50/70 border border-slate-200/70">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-800">
                                    Batas Minimal Topup Deposit (Rp)
                                </label>
                                <span className="text-[11px] font-mono font-bold text-emerald-700">
                                    Rp {Number(data.min_topup).toLocaleString('id-ID')}
                                </span>
                            </div>
                            <Input
                                type="number"
                                value={data.min_topup}
                                onChange={(e) => setData('min_topup', Number(e.target.value))}
                                error={errors.min_topup}
                                min={1000}
                                max={10000000}
                                step={1000}
                                required
                            />
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                                Nominal minimal yang diizinkan saat merchant membuat tiket deposit saldo baru.
                            </p>
                        </div>
                    </div>
                </Card>

                {/* 2. QRIS Resmi Admin untuk Topup Saldo Merchant */}
                <Card className="p-6 bg-white border border-slate-200 shadow-xs space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80">
                                <QrCode className="size-5" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    QRIS Resmi Admin untuk Topup Saldo
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Unggah barcode/gambar QRIS toko Anda. QRIS ini akan dipindai merchant saat melakukan pembayaran deposit.
                                </p>
                            </div>
                        </div>
                        <Badge variant="success" size="sm" dot>
                            Metode Utama
                        </Badge>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Kolom Kiri: Upload Gambar QRIS & Preview */}
                        <div className="lg:col-span-5 space-y-3">
                            <label className="block text-xs font-bold text-slate-800">
                                Gambar Barcode QRIS Resmi (Upload Foto / File)
                            </label>

                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center text-center space-y-3">
                                {previewUrl ? (
                                    <div className="relative group p-2 bg-white rounded-xl border border-slate-200 shadow-2xs">
                                        <img
                                            src={previewUrl}
                                            alt="Preview QRIS Admin"
                                            className="size-48 object-contain rounded-lg"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleRemoveImage}
                                            className="absolute top-3 right-3 p-1.5 rounded-lg bg-rose-600 text-white shadow-xs hover:bg-rose-700 transition-colors"
                                            title="Hapus Gambar"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                ) : qris_svg_preview ? (
                                    <div className="p-2 bg-white rounded-xl border border-slate-200 shadow-2xs">
                                        <img
                                            src={qris_svg_preview}
                                            alt="Preview QRIS SVG"
                                            className="size-48 object-contain rounded-lg"
                                        />
                                        <span className="text-[10px] text-slate-400 block mt-1">
                                            Rendisi dari string EMVCo
                                        </span>
                                    </div>
                                ) : (
                                    <div className="size-48 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center p-4 text-slate-400 bg-white">
                                        <ImageIcon className="size-10 mb-2 stroke-1" />
                                        <span className="text-xs font-semibold text-slate-600">
                                            Belum Ada Gambar QRIS
                                        </span>
                                        <span className="text-[10px] text-slate-400 mt-0.5">
                                            PNG, JPG, atau WEBP (Maks 5MB)
                                        </span>
                                    </div>
                                )}

                                <div className="w-full">
                                    <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 shadow-2xs transition-colors">
                                        <UploadCloud className="size-4 text-violet-600" />
                                        <span>{previewUrl ? 'Ganti File Gambar QRIS' : 'Pilih File Gambar QRIS'}</span>
                                        <input
                                            type="file"
                                            accept="image/png,image/jpeg,image/jpg,image/webp"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                <p className="text-[11px] text-slate-500 leading-tight">
                                    Gambar QRIS kasir yang Anda upload di sini akan langsung ditampilkan kepada merchant di halaman billing saat isi saldo.
                                </p>
                            </div>
                        </div>

                        {/* Kolom Kanan: Detail Informasi Merchant & Payload EMVCo */}
                        <div className="lg:col-span-7 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Nama Merchant pada QRIS
                                    </label>
                                    <Input
                                        placeholder="Contoh: WARIS TEKNOLOGI INDONESIA"
                                        value={data.qris_topup_merchant_name}
                                        onChange={(e) =>
                                            setData('qris_topup_merchant_name', e.target.value.toUpperCase())
                                        }
                                        error={errors.qris_topup_merchant_name}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Kota Merchant
                                    </label>
                                    <Input
                                        placeholder="Contoh: JAKARTA"
                                        value={data.qris_topup_merchant_city}
                                        onChange={(e) =>
                                            setData('qris_topup_merchant_city', e.target.value.toUpperCase())
                                        }
                                        error={errors.qris_topup_merchant_city}
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    NMID QRIS (National Merchant ID)
                                </label>
                                <Input
                                    placeholder="Contoh: ID1020000012345"
                                    className="font-mono"
                                    value={data.qris_topup_nmid}
                                    onChange={(e) =>
                                        setData('qris_topup_nmid', e.target.value.toUpperCase())
                                    }
                                    error={errors.qris_topup_nmid}
                                />
                                <span className="text-[11px] text-slate-400 mt-1 block">
                                    NMID tercetak di bawah logo QRIS resmi toko Anda.
                                </span>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-semibold text-slate-700">
                                        String Payload EMVCo QRIS Statis (Opsional)
                                    </label>
                                    <span className="text-[10px] text-violet-600 font-mono">
                                        Auto Vector & Dynamic Tag 54
                                    </span>
                                </div>
                                <textarea
                                    rows={3}
                                    placeholder="00020101021126610016ID.CO.QRIS.WWW01189360091800000123450215ID10200000123455204581253033605802ID5923WARIS OFFICIAL..."
                                    value={data.qris_topup_payload}
                                    onChange={(e) => setData('qris_topup_payload', e.target.value)}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-violet-600 shadow-2xs leading-relaxed"
                                />
                                <div className="mt-1 flex items-start gap-1.5 text-[11px] text-slate-500">
                                    <Info className="size-3.5 text-violet-600 shrink-0 mt-0.5" />
                                    <span>
                                        Jika string EMVCo diisi, sistem WARIS dapat secara otomatis mengunci nominal (Tag 54) pada QRIS dinamis setiap tiket deposit merchant!
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Instruksi / Catatan Pembayaran untuk Merchant
                                </label>
                                <textarea
                                    rows={2}
                                    value={data.qris_topup_instructions}
                                    onChange={(e) => setData('qris_topup_instructions', e.target.value)}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-violet-600 shadow-2xs leading-relaxed"
                                    placeholder="Contoh: Pindai QRIS di atas dengan m-Banking atau E-Wallet apa pun. Pastikan nominal transfer sesuai tiket."
                                />
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Save Changes Bottom Action Bar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        <ShieldCheck className="size-4 text-emerald-600" />
                        <span>Perubahan tarif dan QRIS topup akan langsung aktif di halaman merchant tanpa jeda.</span>
                    </div>

                    <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        isLoading={processing}
                        leftIcon={<Save className="size-4" />}
                    >
                        Simpan Semua Pengaturan
                    </Button>
                </div>
            </form>
        </AdminLayout>
    );
}
