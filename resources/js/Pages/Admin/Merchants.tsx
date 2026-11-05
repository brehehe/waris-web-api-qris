import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import { ActionMenuDropdown, ActionMenuItem } from '../../Components/ui/ActionMenuDropdown';
import {
    Search,
    Edit2,
    ToggleLeft,
    ToggleRight,
    Users,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
    QrCode,
    Smartphone
} from 'lucide-react';

interface MerchantItem {
    id: string;
    name: string;
    email: string;
    phone: string;
    custom_fee_per_generate: number | null;
    is_active: boolean;
    created_at: string;
    wallet?: {
        id: string;
        balance: number;
    };
    customer_qris_count: number;
    qris_generations_count: number;
    listener_devices_count: number;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    merchants: {
        data: MerchantItem[];
        links: PaginationLink[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
    };
    default_fee: number;
    search: string | null;
}

export default function AdminMerchants({
    merchants,
    default_fee,
    search: initialSearch,
}: Props) {
    const [search, setSearch] = useState(initialSearch || '');
    const [feeModalTarget, setFeeModalTarget] = useState<MerchantItem | null>(null);

    const feeForm = useForm({
        custom_fee: '' as string | number,
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/merchants', { search }, { preserveState: true });
    };

    const openFeeModal = (merchant: MerchantItem) => {
        setFeeModalTarget(merchant);
        feeForm.setData(
            'custom_fee',
            merchant.custom_fee_per_generate !== null ? merchant.custom_fee_per_generate : ''
        );
    };

    const handleUpdateFee = (e: React.FormEvent) => {
        e.preventDefault();
        if (!feeModalTarget) return;

        feeForm.patch(`/admin/merchants/${feeModalTarget.id}/fee`, {
            onSuccess: () => {
                setFeeModalTarget(null);
                feeForm.reset();
            },
        });
    };

    const handleToggleStatus = (merchant: MerchantItem) => {
        router.patch(`/admin/merchants/${merchant.id}/toggle-status`);
    };

    const getMerchantActionItems = (m: MerchantItem): ActionMenuItem[] => [
        {
            label: 'Atur Tarif Fee',
            icon: <Edit2 className="size-4 text-violet-600" />,
            onClick: () => openFeeModal(m),
        },
        {
            label: m.is_active ? 'Suspend Merchant' : 'Aktifkan Akun',
            icon: m.is_active ? (
                <ToggleRight className="size-4 text-rose-500" />
            ) : (
                <ToggleLeft className="size-4 text-emerald-600" />
            ),
            variant: m.is_active ? 'danger' : 'success',
            divider: true,
            onClick: () => handleToggleStatus(m),
        },
    ];

    return (
        <AdminLayout
            title="Kelola Data Merchant"
            subtitle="Daftar seluruh akun merchant, atur tarif biaya khusus per generate, dan kontrol penangguhan akun"
        >
            <Head title="Data Merchant - WARIS Admin" />

            {/* Standard Enterprise Table Card */}
            <Card className="p-0 overflow-hidden bg-white border border-slate-200 shadow-xs">
                {/* Table Filter & Search Header */}
                <div className="p-4 sm:p-5 border-b border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-display font-bold text-slate-900 text-base">
                                Daftar Merchant Terdaftar
                            </h3>
                            <Badge variant="purple" size="sm">
                                {merchants.total} Total
                            </Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Platform Default Fee: <span className="text-slate-900 font-bold font-mono tabular-nums">Rp {default_fee.toLocaleString('id-ID')}</span> per generate
                        </p>
                    </div>

                    <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-sm w-full">
                        <Input
                            placeholder="Cari nama, email, nomor HP..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            leftIcon={<Search className="size-4" />}
                            className="py-1.5 text-xs"
                        />
                        <Button type="submit" variant="secondary" size="sm">
                            Cari
                        </Button>
                    </form>
                </div>

                {merchants.data.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400 space-y-2">
                        <Users className="size-8 mx-auto text-slate-300" />
                        <p>Tidak ada merchant yang cocok dengan pencarian Anda.</p>
                    </div>
                ) : (
                    <>
                        {/* Desktop Table View (>= md) */}
                        <div className="hidden md:block overflow-x-auto w-full">
                            <table className="w-full text-left text-xs border-collapse min-w-[980px]">
                                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200/80">
                                    <tr>
                                        <th className="py-3 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[170px]">Nama / Kontak Merchant</th>
                                        <th className="py-3 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Saldo Wallet</th>
                                        <th className="py-3 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Tarif Fee Aktif</th>
                                        <th className="py-3 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Assets Terhubung</th>
                                        <th className="py-3 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[100px]">Total Generate</th>
                                        <th className="py-3 px-4 font-semibold whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Status Akun</th>
                                        <th className="py-3 px-4 font-semibold text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[90px]">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {merchants.data.map((m) => {
                                        const activeFee =
                                            m.custom_fee_per_generate !== null
                                                ? m.custom_fee_per_generate
                                                : default_fee;
                                        const isCustom = m.custom_fee_per_generate !== null;

                                        return (
                                            <tr key={m.id} className="hover:bg-slate-50/75 transition-colors">
                                                {/* Merchant Info with Initials Avatar */}
                                                <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                    <div className="flex items-center gap-3">
                                                        <div className="size-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                                                            {m.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <span className="font-semibold text-slate-900 block break-words">
                                                                {m.name}
                                                            </span>
                                                            <span className="text-[11px] text-slate-500 block break-all">
                                                                {m.email}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 block font-mono">
                                                                {m.phone}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Wallet Balance */}
                                                <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums">
                                                    Rp {(m.wallet?.balance ?? 0).toLocaleString('id-ID')}
                                                </td>

                                                {/* Active Fee */}
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                                            Rp {activeFee.toLocaleString('id-ID')}
                                                        </span>
                                                        {isCustom ? (
                                                            <Badge variant="warning" size="sm">
                                                                Custom
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="neutral" size="sm">
                                                                Default
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Assets QRIS & Android Listener */}
                                                <td className="py-3 px-4">
                                                    <div className="text-[11px] space-y-0.5 text-slate-600">
                                                        <div className="flex items-center gap-1">
                                                            <QrCode className="size-3 text-slate-400" />
                                                            <span>QRIS: <strong className="text-slate-900">{m.customer_qris_count}</strong></span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <Smartphone className="size-3 text-slate-400" />
                                                            <span>Listener: <strong className="text-slate-900">{m.listener_devices_count}</strong></span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Generations Count */}
                                                <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                                                    {m.qris_generations_count.toLocaleString('id-ID')}x
                                                </td>

                                                {/* Status Badge */}
                                                <td className="py-3 px-4">
                                                    <Badge variant={m.is_active ? 'success' : 'danger'} size="sm" dot>
                                                        {m.is_active ? 'Aktif' : 'Disuspend'}
                                                    </Badge>
                                                </td>

                                                {/* Actions */}
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex items-center justify-end">
                                                        <ActionMenuDropdown
                                                            items={getMerchantActionItems(m)}
                                                            align="right"
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card List (< md) */}
                        <div className="md:hidden divide-y divide-slate-100">
                            {merchants.data.map((m) => {
                                const activeFee =
                                    m.custom_fee_per_generate !== null
                                        ? m.custom_fee_per_generate
                                        : default_fee;
                                const isCustom = m.custom_fee_per_generate !== null;

                                return (
                                    <div key={m.id} className="p-4 space-y-3 hover:bg-slate-50/75 transition-colors">
                                        <div className="flex items-start justify-between gap-2.5">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="size-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                                                    {m.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="font-semibold text-slate-900 text-xs block truncate">
                                                        {m.name}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 block truncate">
                                                        {m.email} {m.phone ? `· ${m.phone}` : ''}
                                                    </span>
                                                </div>
                                            </div>
                                            <Badge variant={m.is_active ? 'success' : 'danger'} size="sm" dot>
                                                {m.is_active ? 'Aktif' : 'Disuspend'}
                                            </Badge>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                            <div>
                                                <span className="text-[10px] text-slate-400 block font-medium">Saldo Wallet</span>
                                                <span className="font-mono font-bold text-slate-900 text-xs tabular-nums">
                                                    Rp {(m.wallet?.balance ?? 0).toLocaleString('id-ID')}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-[10px] text-slate-400 block font-medium">Tarif Fee</span>
                                                <div className="flex items-center gap-1 mt-0.5">
                                                    <span className="font-mono font-semibold text-slate-900 text-xs tabular-nums">
                                                        Rp {activeFee.toLocaleString('id-ID')}
                                                    </span>
                                                    <span className={`text-[9px] px-1 py-0.2 rounded font-medium ${isCustom ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}`}>
                                                        {isCustom ? 'Custom' : 'Def'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between pt-0.5 text-xs">
                                            <div className="flex items-center gap-2.5 text-[11px] text-slate-500">
                                                <span>QRIS: <strong className="text-slate-800">{m.customer_qris_count}</strong></span>
                                                <span>HP: <strong className="text-slate-800">{m.listener_devices_count}</strong></span>
                                                <span>Trx: <strong className="text-slate-800">{m.qris_generations_count}x</strong></span>
                                            </div>

                                            <ActionMenuDropdown
                                                items={getMerchantActionItems(m)}
                                                align="right"
                                                triggerVariant="button"
                                                triggerLabel="Aksi"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}

                {/* Standard Enterprise Pagination Footer */}
                {merchants.total > 0 && (
                    <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div>
                            Menampilkan <strong className="text-slate-900">{merchants.from || 1}</strong> hingga <strong className="text-slate-900">{merchants.to || merchants.total}</strong> dari <strong className="text-slate-900">{merchants.total}</strong> merchant
                        </div>

                        {merchants.links && merchants.links.length > 3 && (
                            <div className="flex items-center gap-1">
                                {merchants.links.map((link, lIdx) => {
                                    if (!link.url) {
                                        return (
                                            <span
                                                key={lIdx}
                                                className="px-2.5 py-1 text-slate-400 text-xs select-none"
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        );
                                    }
                                    return (
                                        <Link
                                            key={lIdx}
                                            href={link.url}
                                            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${link.active
                                                    ? 'bg-violet-600 text-white border-violet-600'
                                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                                }`}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </Card>

            {/* Modal: Update Custom Fee */}
            <Modal
                isOpen={!!feeModalTarget}
                onClose={() => setFeeModalTarget(null)}
                title={`Atur Biaya Flat Kustom - ${feeModalTarget?.name}`}
                description="Tetapkan biaya khusus per generate untuk merchant VIP atau berikan diskon volume. Kosongkan nilai untuk kembali ke tarif default platform."
                maxWidth="sm"
            >
                <form onSubmit={handleUpdateFee} className="space-y-4">
                    <Input
                        type="number"
                        label="Tarif Kustom (Rp per Generate)"
                        placeholder={`Default: Rp ${default_fee}`}
                        value={feeForm.data.custom_fee}
                        onChange={(e) => feeForm.setData('custom_fee', e.target.value)}
                        error={feeForm.errors.custom_fee}
                        min={0}
                        max={5000}
                    />

                    <p className="text-[11px] text-slate-500 leading-relaxed">
                        Tips: Masukkan <code className="font-mono text-slate-800 font-semibold">50</code> untuk merchant volume tinggi, atau kosongkan input untuk mereset ke tarif default platform (Rp {default_fee}).
                    </p>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setFeeModalTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            isLoading={feeForm.processing}
                        >
                            Simpan Perubahan
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
