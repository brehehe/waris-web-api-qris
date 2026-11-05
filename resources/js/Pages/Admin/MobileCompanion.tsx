import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import { motion, AnimatePresence } from 'motion/react';
import {
    Smartphone,
    Plus,
    Search,
    Radio,
    Battery,
    BatteryCharging,
    Activity,
    Trash2,
    RefreshCw,
    Clock,
    CheckCircle2,
    Copy,
    Check,
    QrCode,
    ExternalLink,
    Download,
    ShieldCheck,
    Zap,
    Users,
    Filter,
    ChevronLeft,
    ChevronRight,
    ToggleLeft,
    ToggleRight,
    Send,
    Sparkles,
    LayoutGrid,
    Table as TableIcon,
} from 'lucide-react';
import { useConfirmToast } from '../../Components/ui/ConfirmAlertToast';
import { ActionMenuDropdown, ActionMenuItem } from '../../Components/ui/ActionMenuDropdown';

interface MerchantOption {
    id: string;
    name: string;
    email: string;
}

interface DeviceItem {
    id: string;
    user_id: string;
    device_name: string;
    pairing_code: string | null;
    device_token: string;
    device_model: string | null;
    android_version: string | null;
    is_online: boolean;
    battery_level: number | null;
    is_charging: boolean | null;
    network_type: string | null;
    signal_dbm: number | null;
    ping_ms: number | null;
    last_heartbeat_at: string | null;
    assigned_qris_codes: string[] | null;
    is_active: boolean;
    notifications_count: number;
    pairing_qr_svg?: string | null;
    created_at: string;
    user?: {
        id: string;
        name: string;
        email: string;
        role: string;
    };
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    devices: {
        data: DeviceItem[];
        links: PaginationLink[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
    };
    stats: {
        total: number;
        online: number;
        offline: number;
        total_notifications: number;
    };
    merchants: MerchantOption[];
    filters: {
        search: string | null;
        status: string;
        merchant_id: string | null;
    };
}

export default function AdminMobileCompanion({
    devices,
    stats,
    merchants = [],
    filters,
}: Props) {
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [merchantFilter, setMerchantFilter] = useState(filters.merchant_id || '');

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [qrModalTarget, setQrModalTarget] = useState<DeviceItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<DeviceItem | null>(null);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        user_id: merchants[0]?.id || '',
        device_name: '',
        device_model: '',
    });

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/mobile-companion', {
            search: search || undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            merchant_id: merchantFilter || undefined,
        }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleFilterChange = (newStatus: string, newMerchantId?: string) => {
        setStatusFilter(newStatus);
        const mId = newMerchantId !== undefined ? newMerchantId : merchantFilter;
        router.get('/admin/mobile-companion', {
            search: search || undefined,
            status: newStatus !== 'all' ? newStatus : undefined,
            merchant_id: mId || undefined,
        }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleCopy = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const handleCreateDevice = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/mobile-companion/devices', {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                reset();
            },
        });
    };

    const { confirm, showToast } = useConfirmToast();

    const handleRegenerateCode = async (device: DeviceItem) => {
        const ok = await confirm({
            title: 'Buat Kode Pairing Baru?',
            message: `Apakah Anda yakin ingin meregenerasi kode pairing untuk "${device.device_name}"? Perangkat HP Android harus dipindai atau dimasukkan ulang dengan kode baru.`,
            variant: 'warning',
            confirmText: 'Ya, Buat Kode Baru',
            cancelText: 'Batal',
        });
        if (ok) {
            router.post(`/admin/mobile-companion/devices/${device.id}/regenerate-code`, {}, {
                onSuccess: () => showToast('Kode pairing berhasil diperbarui', 'success'),
            });
        }
    };

    const handleToggleStatus = async (device: DeviceItem) => {
        const actionName = device.is_active ? 'menonaktifkan' : 'mengaktifkan';
        const ok = await confirm({
            title: `${device.is_active ? 'Nonaktifkan' : 'Aktifkan'} Perangkat?`,
            message: `Konfirmasi untuk ${actionName} perangkat "${device.device_name}".`,
            variant: device.is_active ? 'warning' : 'primary',
            confirmText: device.is_active ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
            cancelText: 'Batal',
        });
        if (ok) {
            router.patch(`/admin/mobile-companion/devices/${device.id}/toggle-status`, {}, {
                onSuccess: () => showToast(`Perangkat berhasil ${device.is_active ? 'dinonaktifkan' : 'diaktifkan'}`, 'success'),
            });
        }
    };

    const handleSimulatePing = (device: DeviceItem) => {
        router.post(`/admin/mobile-companion/devices/${device.id}/simulate-ping`);
    };

    const handleDeleteDevice = () => {
        if (!deleteTarget) return;
        router.delete(`/admin/mobile-companion/devices/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    const getDeviceActionItems = (device: DeviceItem): ActionMenuItem[] => [
        {
            label: 'Kirim Ping Simulasi',
            icon: <Send className="size-4 text-indigo-600" />,
            onClick: () => handleSimulatePing(device),
        },
        ...(device.pairing_code
            ? [
                  {
                      label: 'Tampilkan QR Code',
                      icon: <QrCode className="size-4 text-violet-600" />,
                      onClick: () => setQrModalTarget(device),
                  },
                  {
                      label: 'Regenerate Kode',
                      icon: <RefreshCw className="size-4 text-amber-600" />,
                      onClick: () => handleRegenerateCode(device),
                  },
              ]
            : []),
        {
            label: device.is_active ? 'Nonaktifkan Perangkat' : 'Aktifkan Perangkat',
            icon: device.is_active ? (
                <ToggleRight className="size-4 text-emerald-600" />
            ) : (
                <ToggleLeft className="size-4 text-slate-400" />
            ),
            onClick: () => handleToggleStatus(device),
        },
        {
            label: 'Hapus Perangkat',
            icon: <Trash2 className="size-4 text-rose-500" />,
            variant: 'danger',
            divider: true,
            onClick: () => setDeleteTarget(device),
        },
    ];

    return (
        <AdminLayout
            title="Hp Pendamping (Mobile Companion)"
            subtitle="Pusat kontrol seluruh perangkat Android kasir: pantau jenis mobile, kode pairing, telemetri sinyal, dan mutasi bank masuk"
            headerAction={
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <a
                        href="/download/companion"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 transition-colors flex-1 sm:flex-initial"
                    >
                        <Download className="size-3.5 text-violet-600" />
                        <span>Download APK</span>
                    </a>
                    <a
                        href="/companion"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors flex-1 sm:flex-initial"
                    >
                        <ExternalLink className="size-3.5 text-slate-700" />
                        <span>Web Companion</span>
                    </a>
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus className="size-4" />}
                        onClick={() => setIsCreateModalOpen(true)}
                        className="w-full sm:w-auto"
                    >
                        Daftarkan HP Kasir
                    </Button>
                </div>
            }
        >
            <Head title="Hp Pendamping (Mobile) - Admin WARIS" />

            {/* Architecture Banner */}
            <div className="clean-card bg-gradient-to-r from-violet-900/10 via-purple-900/5 to-transparent p-5 border border-violet-200/80 rounded-2xl mb-6 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                        <div className="size-11 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20 shrink-0">
                            <Smartphone className="size-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    Pusat Manajemen HP Pendamping (Multi-Device)
                                </h3>
                                <Badge variant="purple" size="sm">
                                    1 Device = 1 Kode Pairing
                                </Badge>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                    <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    Pasti Ada Jaringannya
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed text-pretty">
                                Setiap merchant dapat memasang banyak perangkat HP Android (Kasir Meja 1, Kasir Meja 2, Cabang Bintaro, dll.). Tabel di bawah mencatat <strong>jenis mobile (tipe HP)</strong>, <strong>kode pairing unik</strong>, <strong>status online</strong>, dan <strong>telemetri jaringan</strong> yang melaporkan mutasi bank (BCA, Mandiri, BRI, DANA, GoPay) secara otomatis ke WARIS.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Total Perangkat</span>
                        <div className="p-2 rounded-lg bg-violet-50 text-violet-600">
                            <Smartphone className="size-4" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-slate-900">{stats.total}</span>
                        <span className="text-[11px] text-slate-400">device terdaftar</span>
                    </div>
                </Card>

                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Perangkat Online</span>
                        <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                            <Radio className="size-4 animate-pulse" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-emerald-600">{stats.online}</span>
                        <span className="text-[11px] text-emerald-700 font-medium">terhubung aktif</span>
                    </div>
                </Card>

                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Perangkat Offline</span>
                        <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
                            <Clock className="size-4" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-rose-600">{stats.offline}</span>
                        <span className="text-[11px] text-slate-400">menunggu koneksi</span>
                    </div>
                </Card>

                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Mutasi Masuk Terdeteksi</span>
                        <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                            <Zap className="size-4" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-indigo-600">{stats.total_notifications}</span>
                        <span className="text-[11px] text-slate-400">notif terbaca</span>
                    </div>
                </Card>
            </div>

            {/* Filter & Search Bar */}
            <Card className="p-4 mb-6 bg-white border-slate-200 shadow-2xs">
                <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        {/* Search Input */}
                        <div className="relative flex-1">
                            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <Input
                                placeholder="Cari nama HP, jenis mobile, kode pairing (WRS-...), atau merchant..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 h-9.5 text-xs bg-slate-50 border-slate-200 focus:bg-white w-full"
                            />
                        </div>

                        {/* Merchant Filter Dropdown */}
                        <select
                            value={merchantFilter}
                            onChange={(e) => {
                                setMerchantFilter(e.target.value);
                                handleFilterChange(statusFilter, e.target.value);
                            }}
                            className="h-9.5 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                        >
                            <option value="">Semua Merchant</option>
                            {merchants.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.name} ({m.email})
                                </option>
                            ))}
                        </select>

                        <Button type="submit" variant="secondary" size="sm" className="h-9.5 text-xs">
                            Cari
                        </Button>
                    </div>

                    {/* Status Toggle Pills & View Mode */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Status Toggle Pills */}
                        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 shrink-0">
                            <button
                                type="button"
                                onClick={() => handleFilterChange('all')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    statusFilter === 'all'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Semua ({stats.total})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleFilterChange('online')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                    statusFilter === 'online'
                                        ? 'bg-white text-emerald-700 shadow-2xs'
                                        : 'text-slate-600 hover:text-emerald-700'
                                }`}
                            >
                                <span className="size-1.5 rounded-full bg-emerald-500" />
                                <span>Online ({stats.online})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleFilterChange('offline')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                    statusFilter === 'offline'
                                        ? 'bg-white text-rose-700 shadow-2xs'
                                        : 'text-slate-600 hover:text-rose-700'
                                }`}
                            >
                                <span className="size-1.5 rounded-full bg-rose-400" />
                                <span>Offline ({stats.offline})</span>
                            </button>
                        </div>

                        {/* View Switcher: Table vs Cards */}
                        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 shrink-0">
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                    viewMode === 'table'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Tampilan Tabel"
                            >
                                <TableIcon className="size-3.5" />
                                <span>Tabel</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('cards')}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                    viewMode === 'cards'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Tampilan Kartu"
                            >
                                <LayoutGrid className="size-3.5" />
                                <span>Kartu</span>
                            </button>
                        </div>
                    </div>
                </form>
            </Card>

            {/* Mobile Devices Container */}
            {devices.data.length === 0 ? (
                <Card className="p-12 text-center space-y-3 bg-white border-slate-200 shadow-xs">
                    <div className="size-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                        <Smartphone className="size-6" />
                    </div>
                    <h4 className="text-base font-bold text-slate-900">Tidak Ada Perangkat Ditemukan</h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto text-pretty">
                        Belum ada perangkat HP pendamping yang sesuai dengan filter pencarian.
                    </p>
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus className="size-4" />}
                        onClick={() => setIsCreateModalOpen(true)}
                    >
                        Daftarkan Perangkat Baru
                    </Button>
                </Card>
            ) : viewMode === 'table' ? (
                /* TABLE VIEW: Dual-view (Spacious Desktop Table for >= md, Rich Mobile Cards for < md) */
                <Card className="overflow-hidden bg-white border-slate-200 shadow-xs">
                    {/* Desktop Table View (>= md) */}
                    <div className="hidden md:block overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[960px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[180px]">Nama Perangkat</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Merchant Pemilik</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Jenis Mobile (Tipe HP)</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Kode Pairing</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Koneksi & Sinyal</th>
                                    <th className="py-3 px-4 text-center whitespace-normal break-words [overflow-wrap:anywhere] min-w-[70px]">Mutasi</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Terakhir Aktif</th>
                                    <th className="py-3 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {devices.data.map((device) => {
                                    const isOnline = device.is_online;
                                    const hasModel = Boolean(device.device_model);

                                    return (
                                        <tr key={device.id} className="hover:bg-slate-50/80 transition-colors">
                                            {/* Nama Perangkat */}
                                            <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <div className="flex items-center gap-2.5">
                                                    <div className={`p-2 rounded-xl shrink-0 ${
                                                        isOnline ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                                                    }`}>
                                                        <Smartphone className="size-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                                            <span className="break-words">{device.device_name}</span>
                                                            {!device.is_active && (
                                                                <Badge variant="neutral" size="sm">Nonaktif</Badge>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 font-mono break-all">
                                                            ID: {device.id.substring(0, 8)}...
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Merchant */}
                                            <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {device.user ? (
                                                    <div>
                                                        <div className="font-semibold text-slate-900 break-words">{device.user.name}</div>
                                                        <div className="text-[11px] text-slate-400 break-all">{device.user.email}</div>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400 italic">-</span>
                                                )}
                                            </td>

                                            {/* Jenis Mobile / Device Model */}
                                            <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {hasModel ? (
                                                    <div className="space-y-0.5">
                                                        <div className="font-semibold text-slate-900 flex items-center gap-1 flex-wrap">
                                                            <Smartphone className="size-3 text-violet-600 shrink-0" />
                                                            <span className="break-words">{device.device_model}</span>
                                                        </div>
                                                        <div className="text-[10px] text-slate-500 font-mono">
                                                            {device.android_version || 'Android'}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-1">
                                                        <Badge variant="warning" size="sm">
                                                            Menunggu Login
                                                        </Badge>
                                                        <div className="text-[10px] text-slate-400">
                                                            Model akan terdeteksi saat pair
                                                        </div>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Kode Pairing */}
                                            <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <div className="inline-flex items-center gap-1.5 p-1.5 rounded-lg bg-amber-50/80 border border-amber-200">
                                                    <span className="font-mono font-bold text-slate-900 text-xs tracking-wider px-1">
                                                        {device.pairing_code || '-'}
                                                    </span>
                                                    {device.pairing_code && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(device.pairing_code || '')}
                                                                className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-amber-100 transition-colors"
                                                                title="Salin Kode"
                                                            >
                                                                {copiedCode === device.pairing_code ? (
                                                                    <Check className="size-3 text-emerald-600" />
                                                                ) : (
                                                                    <Copy className="size-3" />
                                                                )}
                                                            </button>
                                                            {device.pairing_qr_svg && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setQrModalTarget(device)}
                                                                    className="p-1 rounded text-violet-700 hover:text-violet-900 hover:bg-violet-100 transition-colors"
                                                                    title="Tampilkan QR Code"
                                                                >
                                                                    <QrCode className="size-3" />
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Koneksi & Sinyal ("Pasti Ada Jaringannya") */}
                                            <td className="py-3.5 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <Badge variant={isOnline ? 'success' : 'neutral'} size="sm" dot>
                                                            {isOnline ? 'Online' : 'Offline'}
                                                        </Badge>
                                                        {isOnline && (
                                                            <span className="text-[10px] font-mono text-emerald-700 font-semibold uppercase">
                                                                {device.network_type || 'WIFI'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {isOnline && (
                                                        <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono flex-wrap">
                                                            {device.battery_level !== null && (
                                                                <span className="inline-flex items-center gap-0.5">
                                                                    {device.is_charging ? (
                                                                        <BatteryCharging className="size-3 text-emerald-600" />
                                                                    ) : (
                                                                        <Battery className="size-3" />
                                                                    )}
                                                                    <span>{device.battery_level}%</span>
                                                                </span>
                                                            )}
                                                            {device.signal_dbm !== null && (
                                                                <span>{device.signal_dbm} dBm</span>
                                                            )}
                                                            {device.ping_ms !== null && (
                                                                <span>{device.ping_ms} ms</span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Mutasi Masuk */}
                                            <td className="py-3.5 px-4 text-center whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <span className="inline-flex items-center justify-center min-w-7 px-2 py-0.5 rounded-full text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200">
                                                    {device.notifications_count}
                                                </span>
                                            </td>

                                            {/* Terakhir Aktif */}
                                            <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {device.last_heartbeat_at ? (
                                                    <div>
                                                        <div className="font-medium text-slate-700">
                                                            {new Date(device.last_heartbeat_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400">
                                                            {new Date(device.last_heartbeat_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400 italic">Belum ada aktivitas</span>
                                                )}
                                            </td>

                                            {/* Aksi */}
                                            <td className="py-3.5 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere]">
                                                <div className="flex items-center justify-end">
                                                    <ActionMenuDropdown
                                                        items={getDeviceActionItems(device)}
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
                        {devices.data.map((device) => {
                            const isOnline = device.is_online;
                            const hasModel = Boolean(device.device_model);

                            return (
                                <div key={device.id} className="p-4 space-y-3 hover:bg-slate-50/75 transition-colors">
                                    {/* Header: Device Name, Status, Active */}
                                    <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex items-start gap-2.5 min-w-0">
                                            <div className={`p-2 rounded-xl shrink-0 ${
                                                isOnline ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                                            }`}>
                                                <Smartphone className="size-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5 flex-wrap">
                                                    <span className="break-words">{device.device_name}</span>
                                                    {!device.is_active && (
                                                        <Badge variant="neutral" size="sm">Nonaktif</Badge>
                                                    )}
                                                </div>
                                                <div className="text-[10px] text-slate-400 font-mono break-all">
                                                    ID: {device.id.substring(0, 10)}...
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                            <Badge variant={isOnline ? 'success' : 'neutral'} size="sm" dot>
                                                {isOnline ? 'Online' : 'Offline'}
                                            </Badge>
                                            {isOnline && (
                                                <span className="text-[9px] font-mono text-emerald-700 font-semibold uppercase">
                                                    {device.network_type || 'WIFI'}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Merchant & HP Model Meta */}
                                    <div className="grid grid-cols-2 gap-2 text-xs p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                        <div className="min-w-0">
                                            <span className="text-[10px] text-slate-400 block font-medium">Merchant</span>
                                            <span className="font-semibold text-slate-900 text-[11px] block truncate">
                                                {device.user?.name || '-'}
                                            </span>
                                            <span className="text-[10px] text-slate-400 block truncate">
                                                {device.user?.email || ''}
                                            </span>
                                        </div>
                                        <div className="min-w-0">
                                            <span className="text-[10px] text-slate-400 block font-medium">Jenis Mobile</span>
                                            {hasModel ? (
                                                <>
                                                    <span className="font-semibold text-slate-900 text-[11px] block truncate">
                                                        {device.device_model}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 font-mono block truncate">
                                                        {device.android_version || 'Android'}
                                                    </span>
                                                </>
                                            ) : (
                                                <Badge variant="warning" size="sm" className="mt-0.5">
                                                    Menunggu Login
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    {/* Pairing Code + Sinyal Telemetry Bar */}
                                    <div className="flex items-center justify-between gap-2 p-2 bg-amber-50/70 border border-amber-200/80 rounded-xl">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="text-[10px] font-semibold text-amber-900 uppercase shrink-0">Pair:</span>
                                            <span className="font-mono font-bold text-xs text-slate-900 tracking-wider">
                                                {device.pairing_code || '-'}
                                            </span>
                                            {device.pairing_code && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(device.pairing_code || '')}
                                                    className="p-1 rounded text-slate-600 hover:text-slate-900 hover:bg-amber-100 transition-colors shrink-0"
                                                    title="Salin Kode"
                                                >
                                                    {copiedCode === device.pairing_code ? (
                                                        <Check className="size-3 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="size-3" />
                                                    )}
                                                </button>
                                            )}
                                        </div>

                                        {isOnline ? (
                                            <div className="flex items-center gap-2 text-[10px] text-slate-600 font-mono shrink-0">
                                                {device.battery_level !== null && (
                                                    <span className="inline-flex items-center gap-0.5">
                                                        {device.is_charging ? (
                                                            <BatteryCharging className="size-3 text-emerald-600" />
                                                        ) : (
                                                            <Battery className="size-3" />
                                                        )}
                                                        {device.battery_level}%
                                                    </span>
                                                )}
                                                {device.signal_dbm !== null && <span>{device.signal_dbm} dBm</span>}
                                                {device.ping_ms !== null && <span>{device.ping_ms} ms</span>}
                                            </div>
                                        ) : (
                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                {device.last_heartbeat_at
                                                    ? `${new Date(device.last_heartbeat_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                                                    : 'Belum ada sinyal'}
                                            </span>
                                        )}
                                    </div>

                                    {/* Action Bar & Mutation Count */}
                                    <div className="flex items-center justify-between pt-1 text-xs">
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                            <span className="font-semibold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200 text-[10px]">
                                                {device.notifications_count} Mutasi
                                            </span>
                                            {device.last_heartbeat_at && (
                                                <span className="text-[10px] text-slate-400">
                                                    · {new Date(device.last_heartbeat_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                                </span>
                                            )}
                                        </div>

                                        <ActionMenuDropdown
                                            items={getDeviceActionItems(device)}
                                            align="right"
                                            triggerVariant="button"
                                            triggerLabel="Aksi"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            ) : (
                /* RESPONSIVE CARD GRID VIEW */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {devices.data.map((device) => {
                        const isOnline = device.is_online;
                        const hasModel = Boolean(device.device_model);

                        return (
                            <Card
                                key={device.id}
                                className={`relative transition-colors bg-white border shadow-xs p-4 space-y-3.5 ${
                                    isOnline ? 'border-emerald-300' : 'border-slate-200'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <div className={`p-2 rounded-xl shrink-0 ${
                                            isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                                        }`}>
                                            <Smartphone className="size-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-900 text-sm whitespace-normal break-words [overflow-wrap:anywhere]">
                                                {device.device_name}
                                            </h4>
                                            <span className="text-[11px] text-slate-500 whitespace-normal break-words [overflow-wrap:anywhere] block">
                                                {device.user?.name} · {device.user?.email}
                                            </span>
                                        </div>
                                    </div>

                                    <Badge variant={isOnline ? 'success' : 'neutral'} size="sm" dot>
                                        {isOnline ? 'Online' : 'Offline'}
                                    </Badge>
                                </div>

                                {/* Jenis Mobile & Kode Pairing */}
                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500 font-medium text-[11px]">Jenis Mobile:</span>
                                        <span className="font-semibold text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere] text-right">
                                            {hasModel ? device.device_model : 'Menunggu Login'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500 font-medium text-[11px]">Kode Pairing:</span>
                                        <span className="font-mono font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200">
                                            {device.pairing_code || '-'}
                                        </span>
                                    </div>
                                </div>

                                {/* Telemetry if Online */}
                                {isOnline && (
                                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                            <span className="text-[10px] text-slate-400 block">Jaringan</span>
                                            <span className="font-semibold text-slate-800 font-mono text-[11px]">
                                                {device.network_type || 'WIFI'}
                                            </span>
                                        </div>
                                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                            <span className="text-[10px] text-slate-400 block">Baterai</span>
                                            <span className="font-semibold text-slate-800 font-mono text-[11px]">
                                                {device.battery_level !== null ? `${device.battery_level}%` : '-'}
                                            </span>
                                        </div>
                                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                            <span className="text-[10px] text-slate-400 block">Latensi</span>
                                            <span className="font-semibold text-slate-800 font-mono text-[11px]">
                                                {device.ping_ms !== null ? `${device.ping_ms}ms` : '-'}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Bottom Actions */}
                                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                    <span className="text-[11px] text-slate-400">
                                        {device.notifications_count} mutasi terbaca
                                    </span>
                                    <ActionMenuDropdown
                                        items={getDeviceActionItems(device)}
                                        align="right"
                                    />
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Pagination */}
            {devices.links && devices.links.length > 3 && (
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs mt-4 flex items-center justify-between">
                        <span className="text-xs text-slate-500">
                            Menampilkan {devices.from || 0} - {devices.to || 0} dari {devices.total} perangkat
                        </span>
                        <div className="flex items-center gap-1">
                            {devices.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                                        link.active
                                            ? 'bg-violet-600 text-white font-bold'
                                            : !link.url
                                            ? 'text-slate-300 pointer-events-none'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    </div>
                )}

            {/* Modal: Tambah Perangkat Baru */}
            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                title="Daftarkan HP Kasir Baru (Generate Kode Pairing)"
            >
                <form onSubmit={handleCreateDevice} className="space-y-4">
                    <p className="text-xs text-slate-500">
                        Sistem akan meng-generate <strong>1 Kode Pairing Unik</strong> khusus untuk perangkat HP kasir ini.
                    </p>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Pilih Merchant Pemilik
                        </label>
                        <select
                            value={data.user_id}
                            onChange={(e) => setData('user_id', e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            required
                        >
                            {merchants.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.name} — ({m.email})
                                </option>
                            ))}
                        </select>
                        {errors.user_id && <span className="text-xs text-rose-500">{errors.user_id}</span>}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Nama Label Perangkat
                        </label>
                        <Input
                            placeholder="Contoh: HP Kasir Meja 1 / HP Server Toko"
                            value={data.device_name}
                            onChange={(e) => setData('device_name', e.target.value)}
                            required
                        />
                        {errors.device_name && <span className="text-xs text-rose-500">{errors.device_name}</span>}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Tipe / Jenis Mobile (Opsional)
                        </label>
                        <Input
                            placeholder="Contoh: Samsung Galaxy A54 / Xiaomi Redmi 12 (Akan otomatis terisi saat login/pairing)"
                            value={data.device_model}
                            onChange={(e) => setData('device_model', e.target.value)}
                        />
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm" isLoading={processing}>
                            Generate Kode Pairing
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal: Tampilkan QR Code Pairing */}
            <Modal
                isOpen={Boolean(qrModalTarget)}
                onClose={() => setQrModalTarget(null)}
                title={`QR Code Pairing: ${qrModalTarget?.device_name || ''}`}
            >
                <div className="text-center space-y-4">
                    <p className="text-xs text-slate-600">
                        Buka aplikasi <strong>WARIS Companion</strong> di HP Android kasir, pilih <strong>Scan QR Pairing</strong> dan arahkan kamera ke barcode berikut:
                    </p>

                    {qrModalTarget?.pairing_qr_svg && (
                        <div className="p-4 bg-white rounded-2xl border border-slate-200 inline-block mx-auto shadow-sm">
                            <img
                                src={qrModalTarget.pairing_qr_svg}
                                alt="QR Pairing"
                                className="size-56 object-contain mx-auto"
                            />
                        </div>
                    )}

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 inline-flex items-center gap-3">
                        <span className="text-xs text-slate-500 font-medium">Atau Ketik Kode 6 Karakter:</span>
                        <span className="font-mono text-xl font-bold text-violet-700 tracking-widest">
                            {qrModalTarget?.pairing_code}
                        </span>
                        <button
                            type="button"
                            onClick={() => handleCopy(qrModalTarget?.pairing_code || '')}
                            className="p-1 rounded bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-2xs"
                            title="Salin Kode"
                        >
                            {copiedCode === qrModalTarget?.pairing_code ? (
                                <Check className="size-4 text-emerald-600" />
                            ) : (
                                <Copy className="size-4" />
                            )}
                        </button>
                    </div>

                    <div className="pt-2">
                        <a
                            href={`/companion?pair=${qrModalTarget?.pairing_code}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:underline"
                        >
                            <span>Buka di Web Companion Simulator</span>
                            <ExternalLink className="size-3.5" />
                        </a>
                    </div>
                </div>
            </Modal>

            {/* Modal: Konfirmasi Hapus */}
            <Modal
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Perangkat HP Pendamping"
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600">
                        Apakah Anda yakin ingin menghapus perangkat <strong>{deleteTarget?.device_name}</strong> ({deleteTarget?.pairing_code})? Perangkat ini tidak akan lagi dapat membaca notifikasi bank.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
                            Batal
                        </Button>
                        <Button type="button" variant="danger" size="sm" onClick={handleDeleteDevice}>
                            Hapus Perangkat
                        </Button>
                    </div>
                </div>
            </Modal>
        </AdminLayout>
    );
}

