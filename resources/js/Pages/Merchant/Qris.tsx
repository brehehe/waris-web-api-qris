import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import {
    QrCode,
    Plus,
    Copy,
    Check,
    Trash2,
    ToggleLeft,
    ToggleRight,
    Store,
    MapPin,
    Camera,
    UploadCloud,
    Sparkles,
} from 'lucide-react';
import { QrisPhotoUploader, QrisDecodedData } from '../../Components/ui/QrisPhotoUploader';

interface CustomerQrisItem {
    id: string;
    qris_code: string;
    label: string;
    merchant_name: string;
    merchant_city: string;
    acquirer_nns: string | null;
    raw_payload: string;
    is_active: boolean;
    generations_count: number;
    created_at: string;
}

interface Props {
    qris_list?: CustomerQrisItem[];
}

export default function QrisIndex({ qris_list = [] }: Props) {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<CustomerQrisItem | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        label: '',
        qris_code: '',
        raw_payload: '',
        is_active: true,
    });

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedCode(text);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        post('/dashboard/qris', {
            onSuccess: () => {
                setIsAddModalOpen(false);
                reset();
            },
        });
    };

    const handleToggle = (qris: CustomerQrisItem) => {
        router.patch(`/dashboard/qris/${qris.id}/toggle`);
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        router.delete(`/dashboard/qris/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <AppLayout
            title="Manajemen Multi-QRIS"
            subtitle="Daftarkan dan kelola beberapa QRIS statis dari berbagai bank untuk dirotasi secara otomatis"
            headerAction={
                <div className="flex items-center gap-2">
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Camera className="size-4" />}
                        onClick={() => setIsAddModalOpen(true)}
                    >
                        Upload Foto & Pindai QRIS
                    </Button>
                </div>
            }
        >
            <Head title="Multi-QRIS Management - WARIS" />

            {/* List Table Card */}
            <Card className="p-0 overflow-hidden bg-white border-slate-200 shadow-xs">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Koleksi QRIS Statis Anda ({qris_list.length})
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Gunakan kode unik di request API atau kirim <code className="text-violet-700 bg-violet-50 px-1 py-0.5 rounded font-mono text-[11px]">qris_code: "random"</code> untuk auto-rotation.
                        </p>
                    </div>
                </div>

                {qris_list.length === 0 ? (
                    <div className="p-12 text-center space-y-3">
                        <div className="size-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                            <QrCode className="size-6" />
                        </div>
                        <h4 className="text-base font-bold text-slate-900">Belum Ada QRIS Terdaftar</h4>
                        <p className="text-xs text-slate-500 max-w-md mx-auto text-pretty">
                            Masukkan data payload QRIS Statis Anda dari kasir atau dashboard bank untuk mulai menggenerasi QRIS Dinamis.
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<Plus className="size-4" />}
                            onClick={() => setIsAddModalOpen(true)}
                        >
                            Daftarkan QRIS Pertama
                        </Button>
                    </div>
                ) : (
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-xs border-collapse min-w-[900px]">
                            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[170px]">Kode QRIS (API Key)</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[190px]">Label & Merchant Info</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[130px]">Lokasi Toko</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Generations</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[90px]">Status</th>
                                    <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap min-w-[90px]">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {qris_list.map((qris) => (
                                    <tr key={qris.id} className="hover:bg-slate-50/75 transition-colors">
                                        <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                                    {qris.qris_code}
                                                </span>
                                                <button
                                                    onClick={() => handleCopy(qris.qris_code)}
                                                    className="p-1 text-slate-400 hover:text-slate-700 transition-colors"
                                                    title="Salin kode"
                                                    aria-label="Salin kode"
                                                >
                                                    {copiedCode === qris.qris_code ? (
                                                        <Check className="size-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="size-3.5" />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                            <div className="font-semibold text-slate-900 break-words">{qris.label}</div>
                                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 break-words">
                                                <Store className="size-3 shrink-0" />
                                                <span>{qris.merchant_name}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                            <div className="flex items-center gap-1.5 text-slate-600">
                                                <MapPin className="size-3.5 text-slate-400" />
                                                <span>{qris.merchant_city || 'INDONESIA'}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                                            {qris.generations_count.toLocaleString('id-ID')} kali
                                        </td>
                                        <td className="py-3 px-4">
                                            <Badge variant={qris.is_active ? 'success' : 'neutral'} size="sm" dot>
                                                {qris.is_active ? 'Aktif' : 'Nonaktif'}
                                            </Badge>
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggle(qris)}
                                                    aria-label={qris.is_active ? 'Nonaktifkan QRIS' : 'Aktifkan QRIS'}
                                                    className={`p-1.5 rounded-lg border transition-colors ${
                                                        qris.is_active
                                                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                                                            : 'text-slate-400 bg-slate-50 border-slate-200'
                                                    }`}
                                                    title={qris.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                >
                                                    {qris.is_active ? (
                                                        <ToggleRight className="size-4" />
                                                    ) : (
                                                        <ToggleLeft className="size-4" />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget(qris)}
                                                    aria-label="Hapus QRIS"
                                                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors"
                                                    title="Hapus QRIS"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* Modal: Tambah QRIS Baru */}
            <Modal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                title="Daftarkan QRIS Statis Baru"
                description="Unggah foto/screenshot barcode QRIS atau masukkan teks payload EMVCo untuk identifikasi otomatis."
                maxWidth="lg"
            >
                <div className="space-y-4">
                    {/* Auto-scanner photo uploader */}
                    <QrisPhotoUploader
                        title="Unggah Foto / Screenshot QRIS Toko"
                        subtitle="Pilih foto barcode cetak kasir atau screenshot M-Banking. Sistem akan memindai dan mengisi data di bawah secara otomatis."
                        onDetected={(detected) => {
                            setData((prev) => {
                                const cleanMerchant = detected.merchant_name ? detected.merchant_name.trim() : '';
                                const codePrefix = cleanMerchant
                                    ? cleanMerchant.replace(/[^A-Za-z0-9]/g, '').substring(0, 6).toUpperCase()
                                    : Math.random().toString(36).substring(2, 6).toUpperCase();

                                return {
                                    ...prev,
                                    raw_payload: detected.raw_payload,
                                    label: prev.label || (cleanMerchant ? `QRIS ${cleanMerchant}` : 'QRIS Kasir Utama'),
                                    qris_code: prev.qris_code || `QRS-${codePrefix}`,
                                };
                            });
                        }}
                    />

                    <form onSubmit={handleCreate} className="space-y-4 pt-2 border-t border-slate-100">
                        <Input
                            label="Label Identifikasi QRIS"
                            placeholder="Contoh: QRIS BCA Kasir Utama"
                            value={data.label}
                            onChange={(e) => setData('label', e.target.value)}
                            error={errors.label}
                            required
                        />

                        <Input
                            label="Kode QRIS (Opsional, kosongkan untuk auto-generate)"
                            placeholder="Contoh: QRS-BCA-01"
                            value={data.qris_code}
                            onChange={(e) => setData('qris_code', e.target.value.toUpperCase())}
                            error={errors.qris_code}
                            helperText="Kode ini digunakan untuk memilih QRIS spesifik saat request API."
                        />

                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                                Payload QRIS Asli (EMVCo String)
                            </label>
                            <textarea
                                rows={3}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-600 shadow-2xs transition-colors"
                                placeholder="Terisi otomatis saat Anda mengunggah foto QRIS di atas..."
                                value={data.raw_payload}
                                onChange={(e) => setData('raw_payload', e.target.value.trim())}
                                required
                            />
                            {errors.raw_payload && (
                                <p className="text-xs text-rose-600 font-medium">{errors.raw_payload}</p>
                            )}
                            <p className="text-[11px] text-slate-500">
                                Sistem memvalidasi checksum CRC-16 dan mengekstrak nama merchant serta lokasi kota secara otomatis.
                            </p>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                            <Button
                                type="button"
                                variant="secondary"
                                size="md"
                                onClick={() => setIsAddModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="md"
                                isLoading={processing}
                                leftIcon={<Plus className="size-4" />}
                            >
                                Simpan & Validasi QRIS
                            </Button>
                        </div>
                    </form>
                </div>
            </Modal>

            {/* Modal: Konfirmasi Hapus */}
            <Modal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                title="Hapus QRIS Statis?"
                description={`Apakah Anda yakin ingin menghapus QRIS ${deleteTarget?.label} (${deleteTarget?.qris_code})? Tindakan ini tidak dapat dibatalkan.`}
                maxWidth="sm"
            >
                <div className="flex items-center justify-end gap-2.5 pt-3">
                    <Button variant="secondary" size="md" onClick={() => setDeleteTarget(null)}>
                        Batal
                    </Button>
                    <Button variant="danger" size="md" onClick={handleDelete}>
                        Ya, Hapus QRIS
                    </Button>
                </div>
            </Modal>
        </AppLayout>
    );
}
