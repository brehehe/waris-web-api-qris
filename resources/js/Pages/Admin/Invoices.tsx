import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import {
    Receipt,
    Search,
    Plus,
    QrCode,
    Copy,
    Check,
    Clock,
    CheckCircle2,
    XCircle,
    Store,
    Users,
    X,
    Filter,
    ExternalLink,
} from 'lucide-react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import { ActionMenuDropdown, ActionMenuItem } from '../../Components/ui/ActionMenuDropdown';

interface MerchantUser {
    id: string;
    name: string;
    email: string;
}

interface InvoiceItem {
    id: string;
    reference_id: string;
    amount: number;
    unique_code: number;
    final_amount: number;
    fee_charged: number;
    status: 'pending' | 'paid' | 'expired';
    dynamic_payload?: string;
    qr_svg?: string;
    created_at: string;
    expires_at?: string;
    paid_at?: string;
    user?: {
        id: string;
        name: string;
        email: string;
        phone?: string;
    };
    customer_qris?: {
        id: string;
        qris_code: string;
        label: string;
    };
}

interface PageProps {
    invoices: {
        data: InvoiceItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    merchants: MerchantUser[];
    metrics: {
        total_invoices: number;
        paid_invoices: number;
        pending_invoices: number;
        total_volume: number;
    };
    filters: {
        search?: string;
        status?: string;
        merchant_id?: string;
    };
    app_base_url: string;
}

export default function Invoices({ invoices, merchants, metrics, filters, app_base_url }: PageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [merchantFilter, setMerchantFilter] = useState(filters.merchant_id || '');

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedQrInvoice, setSelectedQrInvoice] = useState<InvoiceItem | null>(null);
    const [copiedRef, setCopiedRef] = useState<string | null>(null);

    // Form create invoice
    const [formMerchantId, setFormMerchantId] = useState(merchants[0]?.id || '');
    const [formAmount, setFormAmount] = useState('');
    const [formCustomRef, setFormCustomRef] = useState('');
    const [formExpiry, setFormExpiry] = useState('60');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/invoices', {
            search: search || undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            merchant_id: merchantFilter || undefined,
        }, { preserveState: true });
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedRef(text);
        setTimeout(() => setCopiedRef(null), 2000);
    };

    const handleCreateInvoice = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        router.post('/admin/invoices', {
            merchant_id: formMerchantId,
            amount: Number(formAmount),
            custom_reference: formCustomRef || undefined,
            expires_in_minutes: Number(formExpiry),
        }, {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                setFormAmount('');
                setFormCustomRef('');
                setIsSubmitting(false);
            },
            onError: () => {
                setIsSubmitting(false);
            },
        });
    };

    const statusBadge = (st: string) => {
        switch (st) {
            case 'paid':
                return <Badge variant="success" size="sm" dot>Lunas</Badge>;
            case 'pending':
                return <Badge variant="warning" size="sm" dot>Menunggu</Badge>;
            case 'expired':
                return <Badge variant="neutral" size="sm">Kedaluwarsa</Badge>;
            default:
                return <Badge variant="neutral" size="sm">{st}</Badge>;
        }
    };

    const getInvoiceActionItems = (inv: InvoiceItem): ActionMenuItem[] => [
        ...(inv.qr_svg
            ? [
                  {
                      label: 'Tampilkan QRIS Tag 54',
                      icon: <QrCode className="size-4 text-violet-600" />,
                      onClick: () => setSelectedQrInvoice(inv),
                  },
              ]
            : []),
        {
            label: 'Buka Halaman Bayar',
            icon: <ExternalLink className="size-4 text-slate-600" />,
            href: `/pay/${inv.reference_id}`,
            target: '_blank',
        },
        {
            label: 'Salin No. Invoice',
            icon: <Copy className="size-4 text-slate-500" />,
            onClick: () => handleCopy(inv.reference_id),
        },
    ];

    return (
        <AdminLayout
            title="Kelola Tagihan Platform"
            subtitle="Penerbitan dan pemantauan invoice QRIS dinamis seluruh merchant"
            headerAction={
                <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="size-4" />}
                    onClick={() => setIsCreateModalOpen(true)}
                >
                    Terbitkan Tagihan Baru
                </Button>
            }
        >
            <Head title="Kelola Tagihan Platform - Admin" />

            <div className="space-y-6">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Tagihan</div>
                        <div className="text-2xl font-display font-bold text-slate-900 mt-1">
                            {metrics.total_invoices.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Seluruh merchant</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Tagihan Lunas</div>
                        <div className="text-2xl font-display font-bold text-emerald-600 mt-1">
                            {metrics.paid_invoices.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Terekonsiliasi otomatis</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-amber-600 uppercase tracking-wider">Menunggu Bayar</div>
                        <div className="text-2xl font-display font-bold text-amber-600 mt-1">
                            {metrics.pending_invoices.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Belum kadaluwarsa</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-violet-600 uppercase tracking-wider">Volume Terkumpul</div>
                        <div className="text-2xl font-display font-bold text-violet-700 mt-1 font-mono">
                            Rp {metrics.total_volume.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Total pembayaran sukses</div>
                    </Card>
                </div>

                {/* Filter and Search Bar */}
                <Card className="p-4 bg-white border-slate-200 shadow-xs">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                        <div className="flex-1 relative">
                            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari No. Referensi atau nama merchant..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            >
                                <option value="all">Semua Status</option>
                                <option value="pending">Menunggu Bayar</option>
                                <option value="paid">Lunas</option>
                                <option value="expired">Kedaluwarsa</option>
                            </select>

                            <select
                                value={merchantFilter}
                                onChange={(e) => setMerchantFilter(e.target.value)}
                                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500 max-w-[180px] truncate"
                            >
                                <option value="">Semua Merchant</option>
                                {merchants.map((m) => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </select>

                            <Button type="submit" variant="secondary" size="sm">
                                Terapkan
                            </Button>
                        </div>
                    </form>
                </Card>

                {/* Invoices Data Table */}
                <Card className="overflow-hidden bg-white border-slate-200 shadow-xs">
                    {/* Desktop Table View (>= md) */}
                    <div className="hidden md:block overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[960px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[150px]">No. Invoice</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Merchant Pemilik</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Nominal Pokok</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Tag 54 Terkunci</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[100px]">Status</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Waktu Dibuat</th>
                                    <th className="py-3 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {invoices.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                                            Tidak ada tagihan yang sesuai dengan filter.
                                        </td>
                                    </tr>
                                ) : (
                                    invoices.data.map((inv) => (
                                        <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-bold text-slate-900">{inv.reference_id}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(inv.reference_id)}
                                                        className="p-1 rounded text-slate-400 hover:text-slate-700"
                                                        title="Salin No. Invoice"
                                                    >
                                                        {copiedRef === inv.reference_id ? (
                                                            <Check className="size-3 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="size-3" />
                                                        )}
                                                    </button>
                                                </div>
                                                <span className="text-[10px] text-slate-400 font-sans block">
                                                    QRIS: {inv.customer_qris?.label || 'Default'}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <div className="font-semibold text-slate-900">{inv.user?.name || '-'}</div>
                                                <div className="text-[11px] text-slate-400">{inv.user?.email || '-'}</div>
                                            </td>

                                            <td className="py-3.5 px-4 font-mono font-medium text-slate-700 tabular-nums">
                                                Rp {Number(inv.amount || 0).toLocaleString('id-ID')}
                                            </td>

                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="font-mono font-bold text-violet-700 tabular-nums">
                                                    Rp {Number(inv.final_amount ?? inv.amount ?? 0).toLocaleString('id-ID')}
                                                </span>
                                                {Boolean(inv.unique_code && inv.unique_code > 0) && (
                                                    <span className="text-[10px] text-amber-600 block">
                                                        +{inv.unique_code} kode unik
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {statusBadge(inv.status)}
                                            </td>

                                            <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                                                <div>
                                                    {new Date(inv.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {new Date(inv.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end">
                                                    <ActionMenuDropdown
                                                        items={getInvoiceActionItems(inv)}
                                                        align="right"
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card List (< md) */}
                    <div className="md:hidden divide-y divide-slate-100">
                        {invoices.data.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                                Tidak ada tagihan yang sesuai dengan filter.
                            </div>
                        ) : (
                            invoices.data.map((inv) => (
                                <div key={inv.id} className="p-4 space-y-2.5 hover:bg-slate-50/75 transition-colors">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-mono font-bold text-xs text-slate-900 break-all">{inv.reference_id}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(inv.reference_id)}
                                                    className="p-1 rounded text-slate-400 hover:text-slate-700 shrink-0"
                                                    title="Salin No. Invoice"
                                                >
                                                    {copiedRef === inv.reference_id ? (
                                                        <Check className="size-3 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="size-3" />
                                                    )}
                                                </button>
                                            </div>
                                            <span className="font-semibold text-slate-900 text-xs block truncate mt-0.5">
                                                {inv.user?.name || '-'}
                                            </span>
                                            <span className="text-[10px] text-slate-400 block truncate">
                                                {inv.user?.email || '-'}
                                            </span>
                                        </div>
                                        <div className="shrink-0">
                                            {statusBadge(inv.status)}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                                        <div>
                                            <span className="text-[10px] text-slate-400 block">Tag 54 Terkunci</span>
                                            <span className="font-mono font-bold text-violet-700 tabular-nums">
                                                Rp {Number(inv.final_amount ?? inv.amount ?? 0).toLocaleString('id-ID')}
                                            </span>
                                            {Boolean(inv.unique_code && inv.unique_code > 0) && (
                                                <span className="text-[9px] text-amber-600 block">
                                                    +{inv.unique_code} unik
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] text-slate-400 block">Nominal Pokok</span>
                                            <span className="font-mono text-slate-700 font-semibold tabular-nums text-[11px]">
                                                Rp {Number(inv.amount || 0).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                                        <span className="truncate max-w-[150px]">
                                            QRIS: {inv.customer_qris?.label || 'Default'}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <span>
                                                {new Date(inv.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                            <ActionMenuDropdown
                                                items={getInvoiceActionItems(inv)}
                                                align="right"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>

            {/* Modal: Terbitkan Tagihan Baru */}
            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                title="Terbitkan Tagihan Baru (Platform Admin)"
            >
                <form onSubmit={handleCreateInvoice} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Merchant Target</label>
                        <select
                            value={formMerchantId}
                            onChange={(e) => setFormMerchantId(e.target.value)}
                            required
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                        >
                            {merchants.map((m) => (
                                <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                            ))}
                        </select>
                    </div>

                    <Input
                        label="Nominal Tagihan Pokok (Rp)"
                        type="number"
                        placeholder="Contoh: 1 atau 50000"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                        required
                        min="1"
                    />

                    <Input
                        label="No. Referensi Kustom (Opsional)"
                        type="text"
                        placeholder="Otomatis jika dikosongkan (INV-ADM-...)"
                        value={formCustomRef}
                        onChange={(e) => setFormCustomRef(e.target.value)}
                    />

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Masa Berlaku Tagihan</label>
                        <select
                            value={formExpiry}
                            onChange={(e) => setFormExpiry(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                        >
                            <option value="15">15 Menit</option>
                            <option value="30">30 Menit</option>
                            <option value="60">1 Jam (Standar)</option>
                            <option value="1440">24 Jam</option>
                        </select>
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                        <Button type="button" variant="secondary" onClick={() => setIsCreateModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" isLoading={isSubmitting}>
                            Terbitkan Tagihan
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal: Tampilkan QRIS Tag 54 */}
            {selectedQrInvoice && (
                <Modal
                    isOpen={Boolean(selectedQrInvoice)}
                    onClose={() => setSelectedQrInvoice(null)}
                    title={`QRIS Tagihan: ${selectedQrInvoice.reference_id}`}
                >
                    <div className="text-center space-y-4">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 inline-block shadow-inner">
                            <div
                                className="size-64 mx-auto [&>svg]:size-full"
                                dangerouslySetInnerHTML={{ __html: selectedQrInvoice.qr_svg || '' }}
                            />
                        </div>

                        <div>
                            <div className="text-xs text-slate-500">Total Nominal Terkunci (Tag 54)</div>
                            <div className="text-2xl font-mono font-bold text-violet-700">
                                Rp {Number(selectedQrInvoice.final_amount ?? selectedQrInvoice.amount ?? 0).toLocaleString('id-ID')}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                                Merchant: {selectedQrInvoice.user?.name}
                            </div>
                        </div>

                        <div className="pt-2">
                            <Button variant="secondary" size="sm" onClick={() => setSelectedQrInvoice(null)} className="w-full">
                                Tutup
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </AdminLayout>
    );
}

