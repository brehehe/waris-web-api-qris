import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Card } from '../../Components/ui/Card';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Modal } from '../../Components/ui/Modal';
import {
    Plus,
    Trash2,
    Copy,
    Check,
    Webhook,
    Send,
    ExternalLink
} from 'lucide-react';

interface ApiKeyItem {
    id: string;
    name: string;
    api_key: string;
    is_active: boolean;
    last_used_at: string | null;
    created_at: string;
}

interface WebhookItem {
    id: string;
    url: string;
    secret: string;
    is_active: boolean;
    events: string[];
}

interface DeliveryItem {
    id: string;
    event: string;
    status: 'delivered' | 'failed' | 'retrying';
    http_status_code: number | null;
    response_time_ms: number | null;
    error_message: string | null;
    created_at: string;
    qris_generation?: {
        id: string;
        reference_id: string;
        amount: number;
    };
}

interface NewSecretData {
    api_key?: string;
    api_secret?: string;
}

interface Props {
    api_keys: ApiKeyItem[];
    webhook: WebhookItem | null;
    deliveries: DeliveryItem[];
    new_secret: string | NewSecretData | null;
}

export default function DeveloperIndex({
    api_keys,
    webhook,
    deliveries,
    new_secret,
}: Props) {
    const [isCreateKeyModalOpen, setIsCreateKeyModalOpen] = useState(false);
    const [revokeTarget, setRevokeTarget] = useState<ApiKeyItem | null>(null);
    const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
    const [secretModalOpen, setSecretModalOpen] = useState(!!new_secret);

    const secretApiKey = typeof new_secret === 'object' && new_secret !== null ? new_secret.api_key : null;
    const secretApiSecret = typeof new_secret === 'object' && new_secret !== null
        ? new_secret.api_secret
        : (typeof new_secret === 'string' ? new_secret : null);

    const keyForm = useForm({
        name: 'Kredensial Produksi Baru',
    });

    const webhookForm = useForm({
        url: webhook?.url || '',
        secret: webhook?.secret || '',
        is_active: webhook?.is_active ?? true,
    });

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(id);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const handleCreateKey = (e: React.FormEvent) => {
        e.preventDefault();
        keyForm.post('/dashboard/developer/keys', {
            onSuccess: () => {
                setIsCreateKeyModalOpen(false);
                keyForm.reset();
                setSecretModalOpen(true);
            },
        });
    };

    const handleRevokeKey = () => {
        if (!revokeTarget) return;
        router.delete(`/dashboard/developer/keys/${revokeTarget.id}`, {
            onSuccess: () => setRevokeTarget(null),
        });
    };

    const handleSaveWebhook = (e: React.FormEvent) => {
        e.preventDefault();
        webhookForm.post('/dashboard/developer/webhook');
    };

    const handleTestWebhook = () => {
        router.post('/dashboard/developer/webhook/test');
    };

    return (
        <AppLayout
            title="Kredensial API & Webhook"
            subtitle="Kelola API Key, rahasia signature HMAC-SHA256, dan konfigurasi endpoint penerima notifikasi pembayaran"
            headerAction={
                <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="size-4" />}
                    onClick={() => setIsCreateKeyModalOpen(true)}
                >
                    Generate API Key Baru
                </Button>
            }
        >
            <Head title="Developer Settings - WARIS" />

            {/* Secret Key Alert Modal */}
            <Modal
                isOpen={secretModalOpen && (!!secretApiKey || !!secretApiSecret)}
                onClose={() => setSecretModalOpen(false)}
                title="Simpan Kredensial API Baru Anda!"
                description="Kunci rahasia ini hanya ditampilkan satu kali demi alasan keamanan. Salin dan simpan di file .env server atau aplikasi Anda sekarang."
                maxWidth="md"
            >
                <div className="space-y-3.5">
                    {secretApiKey && (
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                            <div className="text-[10px] uppercase font-bold text-slate-500">
                                API Key (X-API-KEY)
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-bold text-slate-900 break-all select-all">
                                    {secretApiKey}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(secretApiKey, 'new-api-key')}
                                    aria-label="Salin API Key"
                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 bg-white border border-slate-200 shrink-0 shadow-2xs"
                                >
                                    {copiedIndex === 'new-api-key' ? (
                                        <Check className="size-4 text-emerald-600" />
                                    ) : (
                                        <Copy className="size-4" />
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {secretApiSecret && (
                        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                            <div className="text-[10px] uppercase font-bold text-amber-800">
                                Raw API Secret (X-API-SECRET / HMAC Signature)
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-bold text-slate-900 break-all select-all">
                                    {secretApiSecret}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(secretApiSecret, 'new-api-secret')}
                                    aria-label="Salin secret key"
                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 bg-white border border-amber-200 shrink-0 shadow-2xs"
                                >
                                    {copiedIndex === 'new-api-secret' ? (
                                        <Check className="size-4 text-emerald-600" />
                                    ) : (
                                        <Copy className="size-4" />
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end pt-2">
                        <Button
                            variant="primary"
                            size="md"
                            onClick={() => setSecretModalOpen(false)}
                        >
                            Saya Sudah Menyimpan Kredensial Ini
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* API Keys Table */}
            <Card className="p-0 overflow-hidden bg-white border-slate-200 shadow-xs">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="font-display font-bold text-slate-900 text-base">
                            Daftar Kredensial API ({api_keys.length})
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Gunakan header <code className="text-violet-700 bg-violet-50 px-1 py-0.5 rounded font-mono text-[11px]">X-API-KEY</code> di setiap request backend
                        </p>
                    </div>
                    <a
                        href="/docs#autentikasi"
                        target="_blank"
                        className="text-xs text-violet-600 hover:text-violet-700 flex items-center gap-1 font-medium transition-colors"
                    >
                        <span>Panduan Autentikasi</span>
                        <ExternalLink className="size-3.5" />
                    </a>
                </div>

                <div className="overflow-x-auto w-full">
                    <table className="w-full text-left text-xs border-collapse min-w-[850px]">
                        <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                            <tr>
                                <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[150px]">Nama Kredensial</th>
                                <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[220px]">API Key Publik</th>
                                <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[90px]">Status</th>
                                <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[140px]">Terakhir Digunakan</th>
                                <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap min-w-[90px]">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {api_keys.map((key) => (
                                <tr key={key.id} className="hover:bg-slate-50/75 transition-colors">
                                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-normal break-words [overflow-wrap:anywhere]">
                                        {key.name}
                                    </td>
                                    <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                        <div className="inline-flex items-center gap-2 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
                                            <span className="font-mono text-slate-800 text-xs break-all">
                                                {key.api_key}
                                            </span>
                                            <button
                                                onClick={() => handleCopy(key.api_key, `api-${key.id}`)}
                                                className="text-slate-400 hover:text-slate-700"
                                                title="Salin Key"
                                                aria-label="Salin API Key"
                                            >
                                                {copiedIndex === `api-${key.id}` ? (
                                                    <Check className="size-3.5 text-emerald-600" />
                                                ) : (
                                                    <Copy className="size-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </td>
                                    <td className="py-3 px-4">
                                        <Badge variant={key.is_active ? 'success' : 'neutral'} size="sm" dot>
                                            {key.is_active ? 'Aktif' : 'Dicabut'}
                                        </Badge>
                                    </td>
                                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                                        {key.last_used_at
                                            ? new Date(key.last_used_at).toLocaleDateString('id-ID')
                                            : 'Belum pernah'}
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                        <button
                                            type="button"
                                            onClick={() => setRevokeTarget(key)}
                                            aria-label="Cabut API Key"
                                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors"
                                            title="Cabut API Key"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Webhook Configuration Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Webhook Form */}
                <div className="lg:col-span-1">
                    <Card className="p-6 bg-white border-slate-200 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5">
                            <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80">
                                <Webhook className="size-5" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    Endpoint Webhook
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Target URL notifikasi uang masuk
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSaveWebhook} className="space-y-3.5">
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Webhook Target URL
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            webhookForm.setData(
                                                'url',
                                                `${window.location.origin}/api/v1/webhook-test-receiver`
                                            )
                                        }
                                        className="text-[10px] text-violet-600 hover:text-violet-700 font-semibold underline underline-offset-2"
                                    >
                                        Isi Endpoint Uji Coba
                                    </button>
                                </div>
                                <Input
                                    placeholder="https://api.tokoanda.com/v1/webhook"
                                    value={webhookForm.data.url}
                                    onChange={(e) => webhookForm.setData('url', e.target.value)}
                                    error={webhookForm.errors.url}
                                    required
                                />
                            </div>

                            <Input
                                label="Secret Key Signature (Opsional)"
                                placeholder="wrs_sec_••••••••••••"
                                value={webhookForm.data.secret}
                                onChange={(e) => webhookForm.setData('secret', e.target.value)}
                                error={webhookForm.errors.secret}
                                helperText="Untuk validasi header X-WARIS-Signature HMAC-SHA256"
                            />

                            <div className="flex items-center gap-2 pt-1">
                                <input
                                    type="checkbox"
                                    id="webhook_active"
                                    checked={webhookForm.data.is_active}
                                    onChange={(e) => webhookForm.setData('is_active', e.target.checked)}
                                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500 size-4"
                                />
                                <label htmlFor="webhook_active" className="text-xs text-slate-700 cursor-pointer select-none">
                                    Aktifkan pengiriman webhook
                                </label>
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="md"
                                    className="flex-1"
                                    isLoading={webhookForm.processing}
                                >
                                    Simpan Webhook
                                </Button>
                                {webhook && (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="md"
                                        onClick={handleTestWebhook}
                                        aria-label="Kirim Webhook Test"
                                        title="Kirim Webhook Tes Ping"
                                    >
                                        <Send className="size-4 text-slate-600" />
                                    </Button>
                                )}
                            </div>
                        </form>
                    </Card>
                </div>

                {/* Webhook Deliveries Log */}
                <div className="lg:col-span-2">
                    <Card className="p-0 overflow-hidden bg-white border-slate-200 shadow-xs">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-display font-bold text-slate-900 text-base">
                                    Riwayat Pengiriman Webhook
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Log 10 pengiriman event webhook terakhir ke server Anda
                                </p>
                            </div>
                            <Badge variant="purple" size="sm">
                                Auto Retry Exponential
                            </Badge>
                        </div>

                        {deliveries.length === 0 ? (
                            <div className="p-8 text-center text-xs text-slate-400">
                                Belum ada pengiriman webhook yang tercatat.
                            </div>
                        ) : (
                            <div className="overflow-x-auto w-full">
                                <table className="w-full text-left text-xs border-collapse min-w-[780px]">
                                    <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100">
                                        <tr>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[160px]">Event & Ref</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[110px]">Status HTTP</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[100px]">Latency</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[100px]">Status</th>
                                            <th className="py-2.5 px-4 font-semibold whitespace-nowrap min-w-[120px]">Waktu</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700">
                                        {deliveries.map((del) => {
                                            const isDelivered = del.status === 'delivered';
                                            return (
                                                <tr key={del.id} className="hover:bg-slate-50/75 transition-colors">
                                                    <td className="py-3 px-4 whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        <span className="font-semibold text-slate-900 block break-words">
                                                            {del.event}
                                                        </span>
                                                        <span className="text-[10px] font-mono text-slate-400 block break-all">
                                                            {del.qris_generation?.reference_id || '-'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 font-mono font-semibold whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        <span
                                                            className={
                                                                del.http_status_code && del.http_status_code < 400
                                                                    ? 'text-emerald-600'
                                                                    : 'text-rose-600'
                                                            }
                                                        >
                                                            {del.http_status_code ? `${del.http_status_code}` : 'TIMEOUT'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px] tabular-nums">
                                                        {del.response_time_ms ? `${del.response_time_ms} ms` : '-'}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <Badge
                                                            variant={isDelivered ? 'success' : 'danger'}
                                                            size="sm"
                                                        >
                                                            {isDelivered ? 'Terkirim' : 'Gagal'}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-normal break-words [overflow-wrap:anywhere]">
                                                        {new Date(del.created_at).toLocaleTimeString('id-ID')}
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
            </div>

            {/* Modal: Buat API Key Baru */}
            <Modal
                isOpen={isCreateKeyModalOpen}
                onClose={() => setIsCreateKeyModalOpen(false)}
                title="Buat API Key Baru"
                description="Beri nama label kredensial baru Anda (contoh: Website Toko, Aplikasi Kasir, Backend Server)."
                maxWidth="sm"
            >
                <form onSubmit={handleCreateKey} className="space-y-4">
                    <Input
                        label="Nama Label Kredensial"
                        placeholder="Contoh: Production API Key"
                        value={keyForm.data.name}
                        onChange={(e) => keyForm.setData('name', e.target.value)}
                        error={keyForm.errors.name}
                        required
                    />

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={() => setIsCreateKeyModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            isLoading={keyForm.processing}
                            leftIcon={<Plus className="size-4" />}
                        >
                            Generate Key
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal: Konfirmasi Cabut Key */}
            <Modal
                isOpen={!!revokeTarget}
                onClose={() => setRevokeTarget(null)}
                title="Cabut API Key?"
                description={`Apakah Anda yakin ingin mencabut API Key "${revokeTarget?.name}"? Aplikasi backend yang menggunakan key ini tidak akan dapat mengakses API WARIS lagi.`}
                maxWidth="sm"
            >
                <div className="flex items-center justify-end gap-2.5 pt-3">
                    <Button variant="secondary" size="md" onClick={() => setRevokeTarget(null)}>
                        Batal
                    </Button>
                    <Button variant="danger" size="md" onClick={handleRevokeKey}>
                        Ya, Cabut Kredensial
                    </Button>
                </div>
            </Modal>
        </AppLayout>
    );
}
