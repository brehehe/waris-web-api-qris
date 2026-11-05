import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Link2,
    Search,
    Copy,
    Check,
    ExternalLink,
    QrCode,
} from 'lucide-react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import { Modal } from '../../Components/ui/Modal';
import { ActionMenuDropdown, ActionMenuItem } from '../../Components/ui/ActionMenuDropdown';

interface MerchantUser {
    id: string;
    name: string;
    email: string;
}

interface PaymentLinkItem {
    id: string;
    reference_id: string;
    amount: number;
    final_amount: number;
    status: 'pending' | 'paid' | 'expired';
    qr_svg?: string;
    created_at: string;
    user?: {
        id: string;
        name: string;
        email: string;
    };
    customer_qris?: {
        id: string;
        qris_code: string;
        label: string;
    };
}

interface PageProps {
    links: {
        data: PaymentLinkItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    merchants: MerchantUser[];
    metrics: {
        total_links: number;
        paid_links: number;
        pending_links: number;
        total_volume: number;
    };
    filters: {
        search?: string;
        status?: string;
        merchant_id?: string;
    };
    app_base_url: string;
}

export default function PaymentLinks({ links, merchants, metrics, filters, app_base_url }: PageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [merchantFilter, setMerchantFilter] = useState(filters.merchant_id || '');

    const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
    const [selectedQrItem, setSelectedQrItem] = useState<PaymentLinkItem | null>(null);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/payment-links', {
            search: search || undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            merchant_id: merchantFilter || undefined,
        }, { preserveState: true });
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedUrl(text);
        setTimeout(() => setCopiedUrl(null), 2000);
    };

    const statusBadge = (st: string) => {
        switch (st) {
            case 'paid':
                return <Badge variant="success" size="sm" dot>Lunas</Badge>;
            case 'pending':
                return <Badge variant="warning" size="sm" dot>Aktif</Badge>;
            case 'expired':
                return <Badge variant="neutral" size="sm">Kedaluwarsa</Badge>;
            default:
                return <Badge variant="neutral" size="sm">{st}</Badge>;
        }
    };

    const getLinkActionItems = (item: PaymentLinkItem, publicUrl: string): ActionMenuItem[] => [
        ...(item.qr_svg
            ? [
                  {
                      label: 'Tampilkan QRIS',
                      icon: <QrCode className="size-4 text-violet-600" />,
                      onClick: () => setSelectedQrItem(item),
                  },
              ]
            : []),
        {
            label: 'Buka Tautan Pembayaran',
            icon: <ExternalLink className="size-4 text-slate-600" />,
            href: publicUrl,
            target: '_blank',
        },
        {
            label: 'Salin Tautan Bayar',
            icon: <Copy className="size-4 text-slate-500" />,
            onClick: () => handleCopy(publicUrl),
        },
    ];

    return (
        <AdminLayout
            title="Kelola Link Bayar Platform"
            subtitle="Monitoring seluruh tautan pembayaran instan yang dibuat merchant"
        >
            <Head title="Kelola Link Bayar Platform - Admin" />

            <div className="space-y-6">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Tautan Dibuat</div>
                        <div className="text-2xl font-display font-bold text-slate-900 mt-1">
                            {metrics.total_links.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Semua tautan /pay/*</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Tautan Lunas</div>
                        <div className="text-2xl font-display font-bold text-emerald-600 mt-1">
                            {metrics.paid_links.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Pembayaran terverifikasi</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-amber-600 uppercase tracking-wider">Tautan Menunggu</div>
                        <div className="text-2xl font-display font-bold text-amber-600 mt-1">
                            {metrics.pending_links.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Menunggu transaksi</div>
                    </Card>

                    <Card className="p-4 bg-white border-slate-200 shadow-xs">
                        <div className="text-xs font-medium text-violet-600 uppercase tracking-wider">Volume Terkumpul</div>
                        <div className="text-2xl font-display font-bold text-violet-700 mt-1 font-mono">
                            Rp {metrics.total_volume.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">Dana masuk via link bayar</div>
                    </Card>
                </div>

                {/* Filter and Search Bar */}
                <Card className="p-4 bg-white border-slate-200 shadow-xs">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                        <div className="flex-1 relative">
                            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari Kode Link atau nama merchant..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            >
                                <option value="all">Semua Status</option>
                                <option value="pending">Aktif / Menunggu</option>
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

                {/* Data Table */}
                <Card className="overflow-hidden bg-white border-slate-200 shadow-xs">
                    {/* Desktop Table View (>= md) */}
                    <div className="hidden md:block overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[960px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Kode Link</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Merchant Pemilik</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Nominal</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[180px]">URL Pembayaran</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Status</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[110px]">Dibuat</th>
                                    <th className="py-3 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {links.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                                            Belum ada tautan pembayaran yang cocok.
                                        </td>
                                    </tr>
                                ) : (
                                    links.data.map((item) => {
                                        const publicUrl = `${app_base_url}/pay/${item.reference_id}`;
                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                                <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                                                    {item.reference_id}
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="font-semibold text-slate-900">{item.user?.name || '-'}</div>
                                                    <div className="text-[11px] text-slate-400">{item.user?.email || '-'}</div>
                                                </td>

                                                <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                                                    Rp {Number(item.final_amount || item.amount).toLocaleString('id-ID')}
                                                </td>

                                                <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                                                    <div className="flex items-center gap-1.5 max-w-xs">
                                                        <span className="truncate text-slate-500 text-[11px] bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                                                            {publicUrl}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(publicUrl)}
                                                            className="p-1 rounded text-slate-400 hover:text-slate-700"
                                                            title="Salin Tautan"
                                                        >
                                                            {copiedUrl === publicUrl ? (
                                                                <Check className="size-3 text-emerald-600" />
                                                            ) : (
                                                                <Copy className="size-3" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    {statusBadge(item.status)}
                                                </td>

                                                <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                                                    {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                </td>

                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <div className="flex items-center justify-end">
                                                        <ActionMenuDropdown
                                                            items={getLinkActionItems(item, publicUrl)}
                                                            align="right"
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card List (< md) */}
                    <div className="md:hidden divide-y divide-slate-100">
                        {links.data.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                                Belum ada tautan pembayaran yang cocok.
                            </div>
                        ) : (
                            links.data.map((item) => {
                                const publicUrl = `${app_base_url}/pay/${item.reference_id}`;
                                return (
                                    <div key={item.id} className="p-4 space-y-2.5 hover:bg-slate-50/75 transition-colors">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <span className="font-mono font-bold text-xs text-slate-900 block break-all">
                                                    {item.reference_id}
                                                </span>
                                                <span className="font-semibold text-slate-900 text-xs block truncate mt-0.5">
                                                    {item.user?.name || '-'}
                                                </span>
                                                <span className="text-[10px] text-slate-400 block truncate">
                                                    {item.user?.email || '-'}
                                                </span>
                                            </div>
                                            <div className="shrink-0">
                                                {statusBadge(item.status)}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                                            <div>
                                                <span className="text-[10px] text-slate-400 block">Nominal Link</span>
                                                <span className="font-mono font-bold text-slate-900 tabular-nums">
                                                    Rp {Number(item.final_amount || item.amount).toLocaleString('id-ID')}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(publicUrl)}
                                                    className="inline-flex items-center gap-1 text-[11px] text-violet-700 bg-violet-50 px-2 py-1 rounded border border-violet-200 font-semibold"
                                                >
                                                    {copiedUrl === publicUrl ? (
                                                        <>
                                                            <Check className="size-3 text-emerald-600" />
                                                            <span>Disalin</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="size-3" />
                                                            <span>Salin Link</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                                            <span>
                                                {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                            <ActionMenuDropdown
                                                items={getLinkActionItems(item, publicUrl)}
                                                align="right"
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </Card>
            </div>

            {/* Modal: Tampilkan QRIS */}
            {selectedQrItem && (
                <Modal
                    isOpen={Boolean(selectedQrItem)}
                    onClose={() => setSelectedQrItem(null)}
                    title={`QRIS Link Bayar: ${selectedQrItem.reference_id}`}
                >
                    <div className="text-center space-y-4">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 inline-block shadow-inner">
                            <div
                                className="size-64 mx-auto [&>svg]:size-full"
                                dangerouslySetInnerHTML={{ __html: selectedQrItem.qr_svg || '' }}
                            />
                        </div>

                        <div>
                            <div className="text-xs text-slate-500">Nominal Tagihan</div>
                            <div className="text-2xl font-mono font-bold text-violet-700">
                                Rp {Number(selectedQrItem.final_amount || selectedQrItem.amount).toLocaleString('id-ID')}
                            </div>
                        </div>

                        <div className="pt-2">
                            <Button variant="secondary" size="sm" onClick={() => setSelectedQrItem(null)} className="w-full">
                                Tutup
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </AdminLayout>
    );
}

