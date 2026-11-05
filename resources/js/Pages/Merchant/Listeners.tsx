import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import { motion, AnimatePresence } from 'motion/react';
import {
    Smartphone,
    Plus,
    Radio,
    Battery,
    BatteryCharging,
    Activity,
    Trash2,
    Clock,
    CheckCircle2,
    Copy,
    Check,
    QrCode,
    ExternalLink,
    Download,
    Sparkles,
    ShieldCheck,
    ArrowRight,
    RefreshCw,
    LayoutGrid,
    Table as TableIcon,
    Zap,
} from 'lucide-react';
import { useConfirmToast } from '../../Components/ui/ConfirmAlertToast';
import { ActionMenuDropdown, ActionMenuItem } from '../../Components/ui/ActionMenuDropdown';

interface DeviceItem {
    id: string;
    device_name: string;
    device_model: string | null;
    android_version: string | null;
    pairing_code: string | null;
    pairing_qr_svg?: string | null;
    is_online: boolean;
    network_type: string | null;
    signal_dbm: number | null;
    battery_level: number | null;
    is_charging: boolean | null;
    ping_ms: number | null;
    last_heartbeat_at: string | null;
    assigned_qris_codes?: string[] | null;
    notifications_count: number;
    created_at: string;
}

interface ActiveQrisItem {
    id: string;
    qris_code: string;
    label: string;
}

interface Props {
    devices?: DeviceItem[];
    active_qris_list?: ActiveQrisItem[];
}

export default function ListenersIndex({ devices = [], active_qris_list = [] }: Props) {
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
    const [isPairModalOpen, setIsPairModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<DeviceItem | null>(null);
    const [qrModalTarget, setQrModalTarget] = useState<DeviceItem | null>(null);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        device_name: '',
        device_model: '',
    });

    const handleCopy = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const handleGeneratePairing = (e: React.FormEvent) => {
        e.preventDefault();
        post('/dashboard/listeners/generate-code', {
            onSuccess: () => {
                setIsPairModalOpen(false);
                reset();
            },
        });
    };

    const { confirm, showToast } = useConfirmToast();

    const handleRegenerateCode = async (device: DeviceItem) => {
        const ok = await confirm({
            title: 'Buat Kode Pairing Baru?',
            message: `Apakah Anda yakin ingin membuat kode pairing baru untuk "${device.device_name}"? Perangkat HP Android harus dipindai atau dimasukkan ulang dengan kode baru ini.`,
            variant: 'warning',
            confirmText: 'Ya, Buat Kode Baru',
            cancelText: 'Batal',
        });

        if (ok) {
            router.post(`/dashboard/listeners/${device.id}/regenerate-code`, {}, {
                onSuccess: () => showToast('Kode pairing berhasil diperbarui', 'success'),
            });
        }
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        router.delete(`/dashboard/listeners/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    const getDeviceActionItems = (device: DeviceItem): ActionMenuItem[] => [
        ...(device.pairing_code
            ? [
                  {
                      label: 'Tampilkan QR Code',
                      icon: <QrCode className="size-4 text-violet-600" />,
                      onClick: () => setQrModalTarget(device),
                  },
                  {
                      label: 'Pair via Web Companion',
                      icon: <ExternalLink className="size-4 text-slate-600" />,
                      href: `/companion?pair=${device.pairing_code}`,
                      target: '_blank',
                  },
                  {
                      label: 'Regenerate Kode',
                      icon: <RefreshCw className="size-4 text-amber-600" />,
                      onClick: () => handleRegenerateCode(device),
                  },
              ]
            : []),
        {
            label: 'Hapus Perangkat',
            icon: <Trash2 className="size-4 text-rose-500" />,
            variant: 'danger',
            divider: true,
            onClick: () => setDeleteTarget(device),
        },
    ];

    const totalDevices = devices.length;
    const onlineDevices = devices.filter((d) => d.is_online).length;
    const totalNotifications = devices.reduce((acc, d) => acc + (d.notifications_count || 0), 0);

    return (
        <AppLayout
            title="Hp Pendamping (Perangkat Kasir)"
            subtitle="HP Android yang membaca notifikasi dana masuk dari aplikasi bank/e-wallet dan melapor ke WARIS"
            headerAction={
                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href="/download/companion"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 transition-colors"
                    >
                        <Download className="size-3.5 text-violet-600" />
                        <span>Download APK Android</span>
                    </a>
                    <a
                        href="/companion"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                    >
                        <Smartphone className="size-3.5 text-slate-700" />
                        <span>Buka Web PWA</span>
                    </a>
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus className="size-4" />}
                        onClick={() => setIsPairModalOpen(true)}
                    >
                        Hubungkan HP Baru
                    </Button>
                </div>
            }
        >
            <Head title="HP Pendamping Kasir - WARIS" />

            {/* Architecture Explainer Card */}
            <div className="clean-card bg-white p-5 border border-slate-200 shadow-xs mb-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                        <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80 shrink-0">
                            <Smartphone className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                                    Fungsi HP Pendamping (Multi-Device Support)
                                </h4>
                                <Badge variant="purple" size="sm">
                                    1 Device = 1 Kode Pairing
                                </Badge>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                    <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    Pasti Ada Jaringannya
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed text-pretty">
                                Anda dapat mendaftarkan beberapa perangkat HP Android (misal: Kasir Meja 1, Kasir Meja 2, Kasir Cabang, dll.). Setiap perangkat memiliki 1 kode pairing tersendiri. HP akan membaca notifikasi dana masuk dari aplikasi bank/e-wallet (BCA, Livin Mandiri, BRImo, BNI, GoPay, OVO, DANA, ShopeePay) dan mencocokkan transaksi secara otomatis.
                            </p>
                        </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                        {/* View Switcher: Table vs Cards */}
                        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                    viewMode === 'table'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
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
                            >
                                <LayoutGrid className="size-3.5" />
                                <span>Kartu</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Metrics Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <span className="text-xs font-medium text-slate-500">Total Perangkat Saya</span>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-slate-900">{totalDevices}</span>
                        <span className="text-[11px] text-slate-400">HP kasir</span>
                    </div>
                </Card>

                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <span className="text-xs font-medium text-slate-500">Perangkat Online</span>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-emerald-600">{onlineDevices}</span>
                        <span className="text-[11px] text-emerald-700 font-medium">terhubung aktif</span>
                    </div>
                </Card>

                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <span className="text-xs font-medium text-slate-500">Perangkat Offline</span>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-rose-600">{totalDevices - onlineDevices}</span>
                        <span className="text-[11px] text-slate-400">menunggu koneksi</span>
                    </div>
                </Card>

                <Card className="p-4 bg-white border-slate-200 shadow-2xs">
                    <span className="text-xs font-medium text-slate-500">Mutasi Masuk Terbaca</span>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-display text-violet-600">{totalNotifications}</span>
                        <span className="text-[11px] text-slate-400">notifikasi</span>
                    </div>
                </Card>
            </div>

            {/* Devices Empty State */}
            {devices.length === 0 ? (
                <Card className="p-12 text-center space-y-3 bg-white border-slate-200 shadow-xs">
                    <div className="size-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                        <Smartphone className="size-6" />
                    </div>
                    <h4 className="text-base font-bold text-slate-900">Belum Ada Perangkat Android Terhubung</h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto text-pretty">
                        Hubungkan perangkat Android kasir atau toko Anda untuk mulai mendeteksi transfer masuk secara otomatis. Anda dapat menambahkan beberapa perangkat sekaligus.
                    </p>
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus className="size-4" />}
                        onClick={() => setIsPairModalOpen(true)}
                    >
                        Generate Kode Pairing
                    </Button>
                </Card>
            ) : viewMode === 'table' ? (
                /* TABLE VIEW: Responsive with clean spacious columns & horizontal scrolling */
                <Card className="overflow-hidden bg-white border-slate-200 shadow-xs">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[900px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[180px]">Nama Perangkat</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[180px]">Jenis Mobile (Tipe HP & OS)</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[130px]">Kode Pairing</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[160px]">Koneksi & Sinyal</th>
                                    <th className="py-3 px-4 text-center whitespace-normal break-words [overflow-wrap:anywhere] min-w-[70px]">Mutasi</th>
                                    <th className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Terakhir Aktif</th>
                                    <th className="py-3 px-4 text-right whitespace-normal break-words [overflow-wrap:anywhere] min-w-[120px]">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {devices.map((device) => {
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
                                                        <div className="font-bold text-slate-900 break-words">{device.device_name}</div>
                                                        <div className="text-[10px] text-slate-400 font-mono break-all">
                                                            ID: {device.id.substring(0, 8)}...
                                                        </div>
                                                    </div>
                                                </div>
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
                                                            {device.android_version || 'Android 14'}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-1">
                                                        <Badge variant="warning" size="sm">
                                                            Menunggu Login
                                                        </Badge>
                                                        <div className="text-[10px] text-slate-400">
                                                            Model terdeteksi saat pair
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
                                                    {device.notifications_count || 0}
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
                </Card>
            ) : (
                /* CARD GRID VIEW */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {devices.map((device) => {
                        const isOnline = device.is_online;

                        return (
                            <Card
                                key={device.id}
                                className={`relative transition-colors bg-white border shadow-xs ${
                                    isOnline ? 'border-emerald-300' : 'border-slate-200'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3 mb-4">
                                    <div className="flex items-center gap-3">
                                        <div
                                            className={`p-2 rounded-xl ${
                                                isOnline
                                                    ? 'bg-emerald-50 text-emerald-600'
                                                    : 'bg-slate-100 text-slate-400'
                                            }`}
                                        >
                                            <Smartphone className="size-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-900 text-sm">{device.device_name}</h4>
                                            <span className="text-[11px] text-slate-500 font-mono">
                                                {device.device_model ? `${device.device_model} · ${device.android_version || 'Android'}` : 'Menunggu Login/Pairing'}
                                            </span>
                                        </div>
                                    </div>

                                    <Badge variant={isOnline ? 'success' : 'neutral'} size="sm" dot>
                                        {isOnline ? 'Online' : 'Offline'}
                                    </Badge>
                                </div>

                                {/* Pairing Banner */}
                                {device.pairing_code && (
                                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2 mb-4">
                                        <div className="flex items-center justify-between text-[10px] font-semibold text-amber-800 uppercase tracking-wider">
                                            <span>Kode Pairing (1 Device = 1 Kode)</span>
                                            <span className="font-mono text-amber-600">Scan QR / Input</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="font-mono text-xl font-bold text-slate-900 tracking-widest">
                                                {device.pairing_code}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {device.pairing_qr_svg && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setQrModalTarget(device)}
                                                        className="p-1.5 rounded-lg text-violet-700 hover:text-violet-900 bg-white border border-amber-200 transition-colors shadow-2xs inline-flex items-center gap-1 text-xs font-semibold"
                                                        title="Tampilkan QR Code Pairing"
                                                    >
                                                        <QrCode className="size-4" />
                                                        <span>QR Code</span>
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(device.pairing_code || '')}
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 bg-white border border-amber-200 shadow-2xs"
                                                    title="Salin Kode"
                                                >
                                                    {copiedCode === device.pairing_code ? (
                                                        <Check className="size-4 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="size-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Telemetry Matrix */}
                                {isOnline && (
                                    <div className="grid grid-cols-2 gap-2 text-xs mb-4">
                                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                                            <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                                                <Radio className="size-3" />
                                                <span>Jaringan</span>
                                            </div>
                                            <div className="font-semibold text-slate-900 flex items-center justify-between">
                                                <span>{device.network_type || 'WIFI'}</span>
                                                <span className="text-[10px] font-mono text-slate-500">
                                                    {device.signal_dbm ? `${device.signal_dbm} dBm` : '-'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
                                            <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                                                <Battery className="size-3" />
                                                <span>Baterai HP</span>
                                            </div>
                                            <div className="font-semibold text-slate-900 flex items-center justify-between">
                                                <span>{device.battery_level ? `${device.battery_level}%` : '-'}</span>
                                                <span className="text-[10px] font-mono text-slate-500">
                                                    {device.ping_ms ? `${device.ping_ms}ms` : '-'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                                    <span className="text-[11px] text-slate-400">
                                        {device.notifications_count || 0} mutasi terdeteksi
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

            {/* Modal: Tambah HP Baru */}
            <Modal
                isOpen={isPairModalOpen}
                onClose={() => setIsPairModalOpen(false)}
                title="Hubungkan HP Kasir Baru (Generate Kode Pairing)"
            >
                <form onSubmit={handleGeneratePairing} className="space-y-4">
                    <p className="text-xs text-slate-500">
                        Setiap perangkat HP Android akan memiliki <strong>1 Kode Pairing Unik</strong>. Masukkan label nama untuk membedakan perangkat ini dengan perangkat kasir Anda yang lain.
                    </p>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Nama Perangkat HP
                        </label>
                        <Input
                            placeholder="Contoh: HP Kasir Meja 1, HP Toko Cabang 2, HP Server BCA"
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
                        <Button type="button" variant="outline" size="sm" onClick={() => setIsPairModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm" isLoading={processing}>
                            Generate Kode Pairing
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal: QR Code Pairing */}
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

            {/* Modal: Hapus Perangkat */}
            <Modal
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Perangkat HP Kasir"
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600">
                        Apakah Anda yakin ingin menghapus perangkat <strong>{deleteTarget?.device_name}</strong>? Perangkat ini tidak akan lagi dapat membaca notifikasi mutasi uang masuk.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
                            Batal
                        </Button>
                        <Button type="button" variant="danger" size="sm" onClick={handleDelete}>
                            Hapus Perangkat
                        </Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
