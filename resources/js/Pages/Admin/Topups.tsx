import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Modal } from '../../Components/ui/Modal';
import { useConfirmToast } from '../../Components/ui/ConfirmAlertToast';
import {
    CheckCircle2,
    XCircle,
    Eye,
    Clock,
    UserCheck,
    CreditCard,
    Receipt,
    ChevronLeft,
    ChevronRight,
    Building2,
    AlertCircle,
    QrCode
} from 'lucide-react';

interface TopupItem {
    id: string;
    invoice_number: string;
    amount: number;
    unique_code: number;
    total_pay: number;
    payment_method: string;
    status: 'pending' | 'approved' | 'rejected' | 'expired';
    proof_file: string | null;
    approved_at: string | null;
    created_at: string;
    user?: {
        id: string;
        name: string;
        email: string;
        phone: string;
    };
    approvedBy?: {
        id: string;
        name: string;
    };
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    topups: {
        data: TopupItem[];
        links: PaginationLink[];
        current_page: number;
        last_page: number;
        from: number;
        to: number;
        total: number;
    };
    current_status: string;
}

export default function AdminTopups({ topups, current_status }: Props) {
    const [previewProof, setPreviewProof] = useState<TopupItem | null>(null);
    const [rejectTarget, setRejectTarget] = useState<TopupItem | null>(null);

    const rejectForm = useForm({
        reason: 'Bukti pembayaran QRIS tidak valid atau mutasi dana belum masuk.',
    });

    const setStatusFilter = (status: string) => {
        router.get('/admin/topups', { status }, { preserveState: true });
    };

    const { confirm, showToast } = useConfirmToast();

    const handleApprove = async (topup: TopupItem) => {
        const ok = await confirm({
            title: 'Setujui Permintaan Deposit?',
            message: `Setujui pembayaran deposit Rp ${(topup.total_pay || topup.amount).toLocaleString('id-ID')} untuk merchant ${topup.user?.name} (${topup.user?.email})?\n\nSaldo pokok sebesar Rp ${topup.amount.toLocaleString('id-ID')} akan langsung dikreditkan secara atomik ke wallet merchant.`,
            variant: 'success',
            confirmText: 'Ya, Setujui Deposit',
            cancelText: 'Batal',
        });

        if (ok) {
            router.post(`/admin/topups/${topup.id}/approve`, {}, {
                onSuccess: () => showToast(`Deposit ${topup.invoice_number} berhasil disetujui`, 'success'),
            });
        }
    };

    const handleReject = (e: React.FormEvent) => {
        e.preventDefault();
        if (!rejectTarget) return;

        rejectForm.post(`/admin/topups/${rejectTarget.id}/reject`, {
            onSuccess: () => {
                setRejectTarget(null);
                rejectForm.reset();
            },
        });
    };

    const statusBadges: Record<
        string,
        { variant: 'warning' | 'success' | 'danger' | 'neutral'; label: string }
    > = {
        pending: { variant: 'warning', label: 'Menunggu Persetujuan' },
        approved: { variant: 'success', label: 'Disetujui' },
        rejected: { variant: 'danger', label: 'Ditolak' },
        expired: { variant: 'neutral', label: 'Kedaluwarsa' },
        cancelled: { variant: 'neutral', label: 'Dibatalkan' },
    };

    const filterTabs = [
        { id: 'pending', label: 'Menunggu Verifikasi' },
        { id: 'approved', label: 'Telah Disetujui' },
        { id: 'rejected', label: 'Ditolak' },
        { id: 'cancelled', label: 'Dibatalkan' },
        { id: 'all', label: 'Semua Tiket' },
    ];

    return (
        <AdminLayout
            title="Verifikasi Antrean Topup QRIS"
            subtitle="Tinjau bukti pembayaran QRIS deposit merchant dan setujui penambahan saldo dompet secara atomik"
        >
            <Head title="Verifikasi Topup QRIS - WARIS Admin" />

            <div className="space-y-4">
                {/* Filter Status Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                        {filterTabs.map((tab) => {
                            const isActive =
                                current_status === tab.id ||
                                (!current_status && tab.id === 'pending');
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                                        isActive
                                            ? 'bg-violet-600 text-white shadow-2xs'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    {tab.id === 'pending' && current_status === 'pending' && topups.total > 0 && (
                                        <span className="bg-white/20 text-white px-1.5 py-0.5 rounded-full text-[10px] font-bold">
                                            {topups.total}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="text-xs text-slate-500 font-medium">
                        Total {topups.total} tiket deposit
                    </div>
                </div>

                {/* Main Data Table Card */}
                <Card className="p-0 overflow-hidden bg-white border border-slate-200 shadow-xs">
                    {topups.data.length === 0 ? (
                        <div className="py-16 text-center space-y-3">
                            <div className="size-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                                <Receipt className="size-6" />
                            </div>
                            <h3 className="text-sm font-semibold text-slate-800">
                                Tidak ada tiket deposit dalam kategori ini
                            </h3>
                            <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                Semua antrean deposit sudah selesai diverifikasi atau belum ada permintaan baru dari merchant.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Desktop Table View (>= md) */}
                            <div className="hidden md:block overflow-x-auto w-full">
                                <table className="w-full text-left text-xs border-collapse min-w-[980px]">
                                    <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200">
                                        <tr>
                                            <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Invoice & Waktu</th>
                                            <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Merchant</th>
                                            <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[140px]">Nominal Masuk</th>
                                            <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Metode</th>
                                            <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Bukti Pembayaran</th>
                                            <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Status</th>
                                            <th className="py-3 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700">
                                        {topups.data.map((topup) => {
                                            const badge = statusBadges[topup.status] || {
                                                variant: 'neutral' as const,
                                                label: topup.status,
                                            };

                                            return (
                                                <tr
                                                    key={topup.id}
                                                    className="hover:bg-slate-50/80 transition-colors"
                                                >
                                                    {/* Invoice & Time */}
                                                    <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        <span className="font-mono font-bold text-slate-900 block break-all">
                                                            {topup.invoice_number}
                                                        </span>
                                                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                                                            <Clock className="size-3" />
                                                            <span>
                                                                {new Date(topup.created_at).toLocaleString('id-ID', {
                                                                    dateStyle: 'medium',
                                                                    timeStyle: 'short',
                                                                })}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    {/* Merchant Info */}
                                                    <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="size-8 rounded-full bg-violet-100 text-violet-700 font-bold flex items-center justify-center text-xs shrink-0">
                                                                {topup.user?.name
                                                                    ? topup.user.name.charAt(0).toUpperCase()
                                                                    : 'M'}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <span className="font-semibold text-slate-900 block break-words">
                                                                    {topup.user?.name ?? 'Merchant Tanpa Nama'}
                                                                </span>
                                                                <span className="text-[11px] text-slate-500 block break-all">
                                                                    {topup.user?.email}
                                                                    {topup.user?.phone ? ` • ${topup.user.phone}` : ''}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Amount Breakdown */}
                                                    <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere] font-mono">
                                                        <div className="text-emerald-700 font-bold text-sm tabular-nums">
                                                            Rp {(topup.total_pay || topup.amount).toLocaleString('id-ID')}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 tabular-nums">
                                                            Pokok: Rp {topup.amount.toLocaleString('id-ID')}
                                                            {topup.unique_code > 0 ? ` + ${topup.unique_code}` : ''}
                                                        </div>
                                                    </td>

                                                    {/* Payment Method */}
                                                    <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-50 text-violet-700 font-semibold text-xs border border-violet-200">
                                                            <QrCode className="size-3 text-violet-600" />
                                                            <span>{topup.payment_method?.toUpperCase() || 'QRIS'}</span>
                                                        </span>
                                                    </td>

                                                    {/* Payment Proof Button */}
                                                    <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        {topup.proof_file ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => setPreviewProof(topup)}
                                                                className="inline-flex items-center gap-1.5 text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1 rounded-lg transition-colors text-xs font-semibold shadow-2xs"
                                                            >
                                                                <Eye className="size-3.5 text-violet-600" />
                                                                <span>Lihat Bukti</span>
                                                            </button>
                                                        ) : (
                                                            <span className="text-slate-400 text-[11px] italic">
                                                                Belum diunggah
                                                            </span>
                                                        )}
                                                    </td>

                                                    {/* Status Badge */}
                                                    <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        <Badge variant={badge.variant} size="sm">
                                                            {badge.label}
                                                        </Badge>
                                                        {topup.approvedBy && (
                                                            <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                                                                <UserCheck className="size-3" />
                                                                <span>Oleh: {topup.approvedBy.name}</span>
                                                            </div>
                                                        )}
                                                    </td>

                                                    {/* Actions */}
                                                    <td className="py-3.5 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        {topup.status === 'pending' ? (
                                                            <div className="inline-flex items-center gap-1.5">
                                                                <Button
                                                                    variant="primary"
                                                                    size="sm"
                                                                    leftIcon={<CheckCircle2 className="size-3.5" />}
                                                                    onClick={() => handleApprove(topup)}
                                                                    title="Setujui dan kreditkan saldo"
                                                                >
                                                                    Setujui
                                                                </Button>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-slate-200"
                                                                    leftIcon={<XCircle className="size-3.5" />}
                                                                    onClick={() => setRejectTarget(topup)}
                                                                    title="Tolak tiket topup"
                                                                >
                                                                    Tolak
                                                                </Button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-400 text-xs font-medium">
                                                                Selesai
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile Card List (< md) */}
                            <div className="md:hidden divide-y divide-slate-100">
                                {topups.data.map((topup) => {
                                    const badge = statusBadges[topup.status] || {
                                        variant: 'neutral' as const,
                                        label: topup.status,
                                    };

                                    return (
                                        <div key={topup.id} className="p-4 space-y-3 hover:bg-slate-50/75 transition-colors">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <span className="font-mono font-bold text-xs text-slate-900 block break-all">
                                                        {topup.invoice_number}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">
                                                        {new Date(topup.created_at).toLocaleString('id-ID', {
                                                            dateStyle: 'medium',
                                                            timeStyle: 'short',
                                                        })}
                                                    </span>
                                                </div>
                                                <Badge variant={badge.variant} size="sm">
                                                    {badge.label}
                                                </Badge>
                                            </div>

                                            <div className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                                <div className="min-w-0">
                                                    <span className="text-[10px] text-slate-400 block">Merchant</span>
                                                    <span className="font-semibold text-slate-900 block truncate">
                                                        {topup.user?.name ?? 'Merchant'}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 block truncate">
                                                        {topup.user?.email}
                                                    </span>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <span className="text-[10px] text-slate-400 block">Total Transfer</span>
                                                    <span className="font-mono font-bold text-emerald-700 text-sm tabular-nums">
                                                        Rp {(topup.total_pay || topup.amount).toLocaleString('id-ID')}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 pt-0.5">
                                                {topup.proof_file ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewProof(topup)}
                                                        className="inline-flex items-center gap-1.5 text-slate-700 hover:text-slate-900 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-2xs"
                                                    >
                                                        <Eye className="size-3.5 text-violet-600" />
                                                        <span>Lihat Bukti</span>
                                                    </button>
                                                ) : (
                                                    <span className="text-slate-400 text-[11px] italic">
                                                        Belum upload bukti
                                                    </span>
                                                )}

                                                {topup.status === 'pending' ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            leftIcon={<CheckCircle2 className="size-3.5" />}
                                                            onClick={() => handleApprove(topup)}
                                                        >
                                                            Setujui
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                                            leftIcon={<XCircle className="size-3.5" />}
                                                            onClick={() => setRejectTarget(topup)}
                                                        >
                                                            Tolak
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400 text-xs font-medium">
                                                        {topup.approvedBy ? `Oleh: ${topup.approvedBy.name}` : 'Selesai'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {/* Standard Enterprise Pagination */}
                    {topups.total > 0 && (
                        <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <div className="text-xs text-slate-500">
                                Menampilkan <span className="font-semibold text-slate-800">{topups.from ?? 0}</span> sampai{' '}
                                <span className="font-semibold text-slate-800">{topups.to ?? 0}</span> dari{' '}
                                <span className="font-semibold text-slate-800">{topups.total}</span> data
                            </div>

                            <div className="flex items-center gap-1">
                                {topups.links.map((link, idx) => {
                                    if (!link.url) {
                                        return (
                                            <span
                                                key={idx}
                                                className="px-2.5 py-1 text-xs text-slate-400 select-none"
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        );
                                    }

                                    return (
                                        <Link
                                            key={idx}
                                            href={link.url}
                                            preserveState
                                            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                                                link.active
                                                    ? 'bg-violet-600 text-white font-semibold shadow-2xs'
                                                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 bg-white border border-slate-200'
                                            }`}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal: Preview Bukti Transfer */}
            <Modal
                isOpen={!!previewProof}
                onClose={() => setPreviewProof(null)}
                title={`Bukti Transfer #${previewProof?.invoice_number}`}
                description={`Merchant: ${previewProof?.user?.name} • Nominal: Rp ${(
                    previewProof?.total_pay ||
                    previewProof?.amount ||
                    0
                ).toLocaleString('id-ID')}`}
                maxWidth="lg"
            >
                <div className="space-y-4">
                    <div className="bg-slate-100 rounded-xl p-3 border border-slate-200 max-h-[60vh] overflow-auto flex items-center justify-center">
                        {previewProof?.proof_file ? (
                            <img
                                src={previewProof.proof_file}
                                alt="Bukti Transfer"
                                className="max-w-full h-auto rounded-lg object-contain shadow-xs"
                            />
                        ) : (
                            <p className="text-xs text-slate-500">File bukti tidak ditemukan.</p>
                        )}
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
                        <div className="flex justify-between text-slate-600">
                            <span>Metode Pembayaran:</span>
                            <span className="font-semibold text-slate-900">{previewProof?.payment_method?.toUpperCase()}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Nominal Transfer:</span>
                            <span className="font-bold text-emerald-700 font-mono">
                                Rp {(previewProof?.total_pay || previewProof?.amount || 0).toLocaleString('id-ID')}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <Button variant="secondary" size="md" onClick={() => setPreviewProof(null)}>
                            Tutup
                        </Button>
                        {previewProof?.status === 'pending' && (
                            <Button
                                variant="primary"
                                size="md"
                                leftIcon={<CheckCircle2 className="size-4" />}
                                onClick={() => {
                                    const t = previewProof;
                                    setPreviewProof(null);
                                    handleApprove(t);
                                }}
                            >
                                Setujui & Tambah Saldo
                            </Button>
                        )}
                    </div>
                </div>
            </Modal>

            {/* Modal: Tolak Topup */}
            <Modal
                isOpen={!!rejectTarget}
                onClose={() => setRejectTarget(null)}
                title={`Tolak Tiket #${rejectTarget?.invoice_number}`}
                description="Berikan alasan penolakan tiket deposit untuk dikirimkan sebagai notifikasi kepada merchant."
                maxWidth="sm"
            >
                <form onSubmit={handleReject} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                            Alasan Penolakan
                        </label>
                        <textarea
                            rows={3}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 shadow-2xs leading-relaxed"
                            value={rejectForm.data.reason}
                            onChange={(e) => rejectForm.setData('reason', e.target.value)}
                            required
                        />
                        {rejectForm.errors.reason && (
                            <p className="text-[11px] text-rose-600">{rejectForm.errors.reason}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setRejectTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="danger"
                            size="md"
                            isLoading={rejectForm.processing}
                        >
                            Konfirmasi Tolak
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
