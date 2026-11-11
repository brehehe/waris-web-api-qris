import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import {
    Smartphone,
    Radio,
    Battery,
    BatteryCharging,
    Wifi,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    RefreshCw,
    LogOut,
    Send,
    ShieldCheck,
    Volume2,
    VolumeX,
    Clock,
    Zap,
    Sparkles,
    CheckCircle,
    Search,
    Filter,
    ArrowDownLeft,
    Building2,
    CreditCard,
    ChevronRight,
    Info,
    ExternalLink,
    Copy,
    Check,
    ReceiptText,
    SlidersHorizontal,
    X,
    Bell,
} from 'lucide-react';
import { Device } from '@capacitor/device';
import { Network } from '@capacitor/network';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';
import { Input } from '../../Components/ui/Input';
import { Card } from '../../Components/ui/Card';
import { Modal } from '../../Components/ui/Modal';
import { ConfirmDialog } from '../../Components/ui/ConfirmAlertToast';

interface PendingTopupItem {
    invoice_number: string;
    total_pay: number;
    amount: number;
    created_at: string;
}

interface TransactionItem {
    id: string;
    bank: string;
    amount: number;
    sender: string;
    raw_text?: string;
    match_status: string;
    reference_id?: string | null;
    created_at: string;
    time_formatted: string;
    date_formatted: string;
}

interface StatsData {
    today_amount: number;
    today_count: number;
    today_matched: number;
}

interface Props {
    api_base_url: string;
    app_version: string;
    sample_pairing_code?: string | null;
    pending_topups?: PendingTopupItem[];
    initial_transactions?: TransactionItem[];
    initial_stats?: StatsData;
}

interface DeviceSession {
    device_id: string;
    device_name: string;
    device_token: string;
    pairing_code?: string;
    assigned_qris_codes?: string[];
}

export default function CompanionApp({
    api_base_url,
    app_version,
    sample_pairing_code = null,
    pending_topups = [],
    initial_transactions = [],
    initial_stats = { today_amount: 0, today_count: 0, today_matched: 0 },
}: Props) {
    const [pairingCode, setPairingCode] = useState(sample_pairing_code || '');
    const [session, setSession] = useState<DeviceSession | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Telemetry State ("Pasti Ada Jaringannya")
    const [batteryLevel, setBatteryLevel] = useState<number>(91);
    const [isCharging, setIsCharging] = useState<boolean>(true);
    const [networkType, setNetworkType] = useState<string>('wifi');
    const [isOnline, setIsOnline] = useState<boolean>(true);
    const [pingLatency, setPingLatency] = useState<number>(24);
    const [lastHeartbeat, setLastHeartbeat] = useState<string>('Baru saja');
    const [soundEnabled, setSoundEnabled] = useState(true);

    // Transactions & Feed State
    const [transactions, setTransactions] = useState<TransactionItem[]>(initial_transactions);
    const [stats, setStats] = useState<StatsData>(initial_stats);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBankFilter, setSelectedBankFilter] = useState<string>('ALL');
    const [selectedDetailTx, setSelectedDetailTx] = useState<TransactionItem | null>(null);

    // Live Alert Banner State (Instant Celebration on Incoming Payment)
    const [liveAlertBanner, setLiveAlertBanner] = useState<{
        bank: string;
        amount: number;
        sender: string;
        referenceId?: string | null;
        message: string;
        time: string;
    } | null>(null);

    // Cashier Test Modal State
    const [isTestModalOpen, setIsTestModalOpen] = useState(false);
    const [testBank, setTestBank] = useState('BCA');
    const [testAmount, setTestAmount] = useState('50000');
    const [testSender, setTestSender] = useState('Budi Santoso (Kasir)');
    const [isSendingTest, setIsSendingTest] = useState(false);

    // Unpair Dialog
    const [isUnpairConfirmOpen, setIsUnpairConfirmOpen] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const [deviceModel, setDeviceModel] = useState('POS Terminal Android 14');
    const [androidVersion, setAndroidVersion] = useState('Android 14 (OneUI 6.0)');
    const heartbeatTimerRef = useRef<any>(null);

    // Load saved device session from localStorage or query params
    useEffect(() => {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const queryPair = urlParams.get('pair');
            if (queryPair) {
                setPairingCode(queryPair.toUpperCase());
            }

            const saved = localStorage.getItem('waris_companion_session');
            if (saved) {
                const parsed = JSON.parse(saved);
                setSession(parsed);
                if ((window as any).WarisNative?.saveToken && parsed.device_token) {
                    (window as any).WarisNative.saveToken(parsed.device_token);
                }
                if ((window as any).WarisNative?.saveServerUrl) {
                    (window as any).WarisNative.saveServerUrl(window.location.origin + '/api/v1/listener/notify');
                }
            }
        } catch {
            // Ignore
        }
    }, []);

    // Web Audio Sound Chime (Crisp double ding for cashier)
    const playChime = () => {
        if (!soundEnabled) return;
        try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;

            // Note 1 (D5)
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(587.33, now);
            gain1.gain.setValueAtTime(0.3, now);
            gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start(now);
            osc1.stop(now + 0.25);

            // Note 2 (A5)
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(880, now + 0.12);
            gain2.gain.setValueAtTime(0.35, now + 0.12);
            gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start(now + 0.12);
            osc2.stop(now + 0.45);
        } catch {
            // Ignore browser autoplay block
        }
    };

    // Voice announcement for cashier (Indonesian SpeechSynthesis)
    const speakNotification = (text: string) => {
        if (!soundEnabled || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'id-ID';
            utterance.rate = 1.05;
            utterance.pitch = 1.1;
            window.speechSynthesis.speak(utterance);
        } catch {
            // Fallback
        }
    };

    // Telemetry setup with Capacitor Device & Network plugins
    useEffect(() => {
        const updateTelemetry = async () => {
            try {
                const batteryInfo = await Device.getBatteryInfo();
                if (batteryInfo.batteryLevel !== undefined) {
                    setBatteryLevel(Math.round(batteryInfo.batteryLevel * 100));
                }
                if (batteryInfo.isCharging !== undefined) {
                    setIsCharging(batteryInfo.isCharging);
                }

                const netStatus = await Network.getStatus();
                setIsOnline(netStatus.connected);
                setNetworkType(netStatus.connectionType || 'wifi');
            } catch {
                if (navigator.onLine !== undefined) {
                    setIsOnline(navigator.onLine);
                }
            }
        };

        updateTelemetry();
        const interval = setInterval(updateTelemetry, 15000);
        return () => clearInterval(interval);
    }, []);

    // Periodic Heartbeat Telemetry ("Pasti Ada Jaringannya")
    useEffect(() => {
        if (!session) return;

        const sendHeartbeat = async () => {
            const startTime = Date.now();
            try {
                const res = await fetch(`${api_base_url}/listener/heartbeat`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-DEVICE-TOKEN': session.device_token,
                    },
                    body: JSON.stringify({
                        battery_level: batteryLevel,
                        is_charging: isCharging,
                        network_type: networkType,
                        signal_dbm: -62,
                        ping_ms: pingLatency,
                    }),
                });

                const latency = Date.now() - startTime;
                setPingLatency(latency);

                if (res.ok) {
                    setIsOnline(true);
                    setLastHeartbeat(new Date().toLocaleTimeString('id-ID'));
                } else {
                    setIsOnline(false);
                }
            } catch {
                setIsOnline(false);
            }
        };

        sendHeartbeat();
        heartbeatTimerRef.current = setInterval(sendHeartbeat, 25000);

        return () => {
            if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
        };
    }, [session, batteryLevel, isCharging, networkType, api_base_url]);

    // Fetch transactions from server
    const fetchTransactions = async () => {
        setIsRefreshing(true);
        try {
            const headers: Record<string, string> = { Accept: 'application/json' };
            if (session?.device_token) {
                headers['X-DEVICE-TOKEN'] = session.device_token;
            }
            const res = await fetch(`/companion/transactions?device_token=${session?.device_token || ''}`, {
                headers,
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.data)) {
                    setTransactions(data.data);
                    if (data.stats) {
                        setStats(data.stats);
                    }
                }
            }
        } catch {
            // Ignore fetch error
        } finally {
            setIsRefreshing(false);
        }
    };

    // Auto-poll transactions every 20 seconds when paired
    useEffect(() => {
        if (!session) return;
        const interval = setInterval(fetchTransactions, 20000);
        return () => clearInterval(interval);
    }, [session]);

    // Pair Device Handler
    const handlePair = async (codeToUse?: string) => {
        const targetCode = (codeToUse || pairingCode).trim().toUpperCase();
        if (!targetCode) {
            setErrorMessage('Harap masukkan kode pairing terlebih dahulu.');
            return;
        }

        setErrorMessage(null);
        setSuccessMessage(null);
        setIsLoading(true);

        try {
            let modelName = deviceModel || 'POS Terminal Android 14';
            let osVersion = androidVersion || 'Android 14';

            try {
                const info = await Device.getInfo();
                if (info.manufacturer && info.model && info.manufacturer !== 'unknown') {
                    modelName = `${info.manufacturer} ${info.model}`;
                    osVersion = `${info.operatingSystem || 'Android'} ${info.osVersion || '14'}`;
                }
            } catch {
                // Keep preset modelName
            }

            const res = await fetch(`${api_base_url}/listener/pair`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pairing_code: targetCode,
                    device_model: modelName,
                    android_version: osVersion,
                }),
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || 'Kode pairing tidak valid atau sudah kedaluwarsa.');
            }

            const newSession: DeviceSession = {
                device_id: data.data.device_id,
                device_name: data.data.device_name,
                device_token: data.data.device_token,
                pairing_code: targetCode,
                assigned_qris_codes: data.data.assigned_qris_codes || [],
            };

            setSession(newSession);
            localStorage.setItem('waris_companion_session', JSON.stringify(newSession));
            if ((window as any).WarisNative?.saveToken && data.data.device_token) {
                (window as any).WarisNative.saveToken(data.data.device_token);
            }
            if ((window as any).WarisNative?.saveServerUrl) {
                (window as any).WarisNative.saveServerUrl(window.location.origin + '/api/v1/listener/notify');
            }
            setSuccessMessage(`Berhasil terhubung ke "${data.data.device_name}"!`);
            playChime();
            speakNotification('Perangkat kasir siap menerima notifikasi dana masuk.');
            fetchTransactions();
        } catch (err: any) {
            setErrorMessage(err.message || 'Gagal menghubungkan perangkat.');
        } finally {
            setIsLoading(false);
        }
    };

    // Quick Trial Pair Handler (1-Click Demo)
    const handleQuickTrialPair = async () => {
        setIsLoading(true);
        setErrorMessage(null);
        try {
            const res = await fetch('/companion/quick-pair', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
            });
            const data = await res.json();
            if (data.success && data.data) {
                const newSession: DeviceSession = {
                    device_id: data.data.device_id,
                    device_name: data.data.device_name,
                    device_token: data.data.device_token,
                    pairing_code: data.data.pairing_code,
                    assigned_qris_codes: data.data.assigned_qris_codes || [],
                };
                setSession(newSession);
                localStorage.setItem('waris_companion_session', JSON.stringify(newSession));
                if ((window as any).WarisNative?.saveToken && data.data.device_token) {
                    (window as any).WarisNative.saveToken(data.data.device_token);
                }
                if ((window as any).WarisNative?.saveServerUrl) {
                    (window as any).WarisNative.saveServerUrl(window.location.origin + '/api/v1/listener/notify');
                }
                setSuccessMessage('Berhasil terhubung via Quick Trial Demo!');
                playChime();
                speakNotification('Perangkat kasir siap menerima notifikasi dana masuk.');
                fetchTransactions();
            } else {
                throw new Error(data.message || 'Gagal melakukan quick pairing.');
            }
        } catch (err: any) {
            setErrorMessage(err.message || 'Gagal quick pair.');
        } finally {
            setIsLoading(false);
        }
    };

    // Unpair Device Handler
    const handleConfirmUnpair = () => {
        localStorage.removeItem('waris_companion_session');
        setSession(null);
        setPairingCode('');
        setSuccessMessage(null);
        setErrorMessage(null);
        setLiveAlertBanner(null);
        setIsUnpairConfirmOpen(false);
    };

    // Send Cashier Test Notification (Simulasi Pembayaran Masuk)
    const handleSendTestNotification = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!session) return;

        setIsSendingTest(true);
        setErrorMessage(null);

        try {
            const amountNum = parseFloat(testAmount.replace(/[^0-9]/g, '')) || 50000;
            const rawText = `[${testBank}] Uang Masuk Rp ${amountNum.toLocaleString('id-ID')} dari ${testSender}. Saldo Anda telah bertambah.`;

            const res = await fetch(`${api_base_url}/listener/notify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-DEVICE-TOKEN': session.device_token,
                },
                body: JSON.stringify({
                    package_name: `com.${testBank.toLowerCase()}.mobilebanking`,
                    bank_name: testBank,
                    amount: amountNum,
                    sender_info: testSender,
                    raw_notification_text: rawText,
                    notification_timestamp: Date.now(),
                }),
            });

            const result = await res.json();

            if (res.ok && result.success) {
                playChime();
                speakNotification(`Dana masuk ${testBank} sebesar Rp ${amountNum.toLocaleString('id-ID')}`);

                const newTx: TransactionItem = {
                    id: result.notification_id || Math.random().toString(),
                    bank: testBank,
                    amount: amountNum,
                    sender: testSender,
                    raw_text: rawText,
                    match_status: result.match_status || 'matched',
                    reference_id: result.matched_reference_id,
                    created_at: new Date().toISOString(),
                    time_formatted: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                    date_formatted: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
                };

                // Prepend to transaction feed
                setTransactions((prev) => [newTx, ...prev]);

                // Update today stats
                setStats((prev) => ({
                    today_amount: prev.today_amount + amountNum,
                    today_count: prev.today_count + 1,
                    today_matched: prev.today_matched + (result.match_status === 'matched' ? 1 : 0),
                }));

                // Show prominent celebration banner
                setLiveAlertBanner({
                    bank: testBank,
                    amount: amountNum,
                    sender: testSender,
                    referenceId: result.matched_reference_id,
                    message: result.message || 'Dana masuk berhasil dicatat!',
                    time: new Date().toLocaleTimeString('id-ID'),
                });

                setIsTestModalOpen(false);
            } else {
                throw new Error(result.message || 'Gagal mengirim notifikasi.');
            }
        } catch (err: any) {
            setErrorMessage(err.message || 'Gagal memproses notifikasi.');
        } finally {
            setIsSendingTest(false);
        }
    };

    // Bank pill styling helper (Vibrant, high contrast)
    const getBankStyle = (bankName: string) => {
        const b = (bankName || '').toUpperCase();
        if (b.includes('BCA')) {
            return { bg: 'bg-blue-600', text: 'text-white' };
        }
        if (b.includes('MANDIRI')) {
            return { bg: 'bg-amber-600', text: 'text-white' };
        }
        if (b.includes('BRI')) {
            return { bg: 'bg-sky-600', text: 'text-white' };
        }
        if (b.includes('BNI')) {
            return { bg: 'bg-teal-600', text: 'text-white' };
        }
        if (b.includes('GOPAY')) {
            return { bg: 'bg-emerald-600', text: 'text-white' };
        }
        if (b.includes('DANA')) {
            return { bg: 'bg-cyan-600', text: 'text-white' };
        }
        if (b.includes('SHOPEE')) {
            return { bg: 'bg-orange-600', text: 'text-white' };
        }
        if (b.includes('QRIS')) {
            return { bg: 'bg-violet-600', text: 'text-white' };
        }
        return { bg: 'bg-slate-700', text: 'text-white' };
    };

    // Filter transactions
    const filteredTransactions = useMemo(() => {
        return transactions.filter((tx) => {
            const matchesBank =
                selectedBankFilter === 'ALL' ||
                tx.bank.toUpperCase().includes(selectedBankFilter) ||
                (selectedBankFilter === 'E-WALLET' && ['GOPAY', 'DANA', 'SHOPEE', 'OVO'].some((ew) => tx.bank.toUpperCase().includes(ew)));

            const query = searchQuery.trim().toLowerCase();
            const matchesQuery =
                !query ||
                tx.bank.toLowerCase().includes(query) ||
                (tx.sender && tx.sender.toLowerCase().includes(query)) ||
                (tx.reference_id && tx.reference_id.toLowerCase().includes(query)) ||
                String(tx.amount).includes(query);

            return matchesBank && matchesQuery;
        });
    }, [transactions, selectedBankFilter, searchQuery]);

    const bankPresets = ['BCA', 'Mandiri', 'BRI', 'BNI', 'GoPay', 'DANA', 'ShopeePay', 'QRIS'];

    return (
        <div className="min-h-dvh bg-white text-slate-900 font-sans flex flex-col items-center justify-start p-3 sm:p-6 selection:bg-emerald-600 selection:text-white">
            <Head title="WARIS Companion - Penerima Notifikasi & Cek Transaksi Masuk" />

            <div className="w-full max-w-xl space-y-4">
                {/* Top App Header (Clean White Card) */}
                <header className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/images/waris-logo.jpg"
                            alt="WARIS"
                            className="size-8 rounded-lg object-cover border border-slate-200"
                        />
                        <div>
                            <div className="flex items-center gap-1.5">
                                <span className="font-display font-bold text-slate-900 text-sm tracking-tight">
                                    WARIS Kasir
                                </span>
                                <Badge variant="purple" size="sm" className="text-[10px] py-0 px-1.5 font-bold">
                                    v{app_version}
                                </Badge>
                            </div>
                            <span className="text-[10px] text-slate-500 block -mt-0.5">
                                Penerima Notifikasi & Cek Transaksi Masuk
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                        {/* Sound Toggle */}
                        <button
                            type="button"
                            onClick={() => {
                                const next = !soundEnabled;
                                setSoundEnabled(next);
                                if (next) playChime();
                            }}
                            className={`p-2 rounded-xl transition-all border ${
                                soundEnabled
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-slate-100 border-slate-200 text-slate-400 hover:bg-slate-200'
                            }`}
                            title={soundEnabled ? 'Suara Bel Aktif' : 'Suara Dimatikan'}
                        >
                            {soundEnabled ? (
                                <Volume2 className="size-4" />
                            ) : (
                                <VolumeX className="size-4" />
                            )}
                        </button>

                        {session && (
                            <button
                                type="button"
                                onClick={() => setIsUnpairConfirmOpen(true)}
                                className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-400 hover:text-rose-600 transition-colors"
                                title="Lepas Ikatan Perangkat (Unpair)"
                            >
                                <LogOut className="size-4" />
                            </button>
                        )}
                    </div>
                </header>

                {/* UNPAIRED STATE: Setup Screen (Clean White Card) */}
                {!session ? (
                    <Card className="p-6 bg-white border border-slate-200 shadow-sm space-y-6 text-slate-900">
                        <div className="text-center space-y-2">
                            <div className="size-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                                <Smartphone className="size-7" />
                            </div>
                            <h2 className="text-xl font-bold font-display text-slate-900 tracking-tight">
                                Hubungkan HP Kasir Anda
                            </h2>
                            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                                Aplikasi ini khusus dirancang untuk <strong>menerima notifikasi dana masuk</strong> dari SMS/M-Banking dan <strong>mengecek mutasi transaksi masuk</strong> toko Anda secara otomatis.
                            </p>
                        </div>

                        {errorMessage && (
                            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                                <AlertCircle className="size-4 shrink-0" />
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        {successMessage && (
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                                <CheckCircle2 className="size-4 shrink-0" />
                                <span>{successMessage}</span>
                            </div>
                        )}

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handlePair();
                            }}
                            className="space-y-4"
                        >
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Masukkan Kode Pairing 6-Karakter
                                </label>
                                <Input
                                    type="text"
                                    placeholder="Contoh: WRS-4890"
                                    value={pairingCode}
                                    onChange={(e) => setPairingCode(e.target.value.toUpperCase())}
                                    className="font-mono text-center tracking-widest text-lg font-bold bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                                    required
                                />
                                <span className="text-[11px] text-slate-400 mt-1 block text-center">
                                    Dapatkan kode pairing di menu <strong>Merchant &gt; Hp Pendamping</strong> toko Anda.
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Jenis HP / Perangkat Kasir
                                </label>
                                <select
                                    value={deviceModel}
                                    onChange={(e) => setDeviceModel(e.target.value)}
                                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                                >
                                    <option value="POS Sunmi V2 Pro (Kasir)">POS Sunmi V2 Pro (Terminal Kasir)</option>
                                    <option value="Samsung Galaxy A54 5G">Samsung Galaxy A54 5G</option>
                                    <option value="Xiaomi Redmi Note 12">Xiaomi Redmi Note 12</option>
                                    <option value="OPPO Reno 11 5G">OPPO Reno 11 5G</option>
                                    <option value="Vivo V29 5G">Vivo V29 5G</option>
                                    <option value="Infinix Note 40 Pro">Infinix Note 40 Pro</option>
                                </select>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                size="md"
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 shadow-xs"
                                isLoading={isLoading}
                                leftIcon={<Zap className="size-4" />}
                            >
                                Hubungkan Sekarang
                            </Button>
                        </form>

                        <div className="pt-3 border-t border-slate-100 space-y-2">
                            <span className="text-[11px] text-slate-500 block text-center">
                                Ingin langsung uji coba tanpa HP fisik?
                            </span>
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                className="w-full bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                                onClick={handleQuickTrialPair}
                                isLoading={isLoading}
                                leftIcon={<Sparkles className="size-4 text-emerald-600" />}
                            >
                                ⚡ Uji Coba Demo (1-Click Pair)
                            </Button>
                        </div>
                    </Card>
                ) : (
                    /* PAIRED STATE: Pure White Theme, High Contrast & Clean */
                    <div className="space-y-4">
                        {/* SECTION 1: STATUS PENERIMA NOTIFIKASI DANA MASUK */}
                        <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-sm space-y-4">
                            {/* Header Status & Radar Animation */}
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3.5">
                                    {/* Animated Radar Pulse */}
                                    <div className="relative flex size-11 shrink-0 items-center justify-center">
                                        <motion.span
                                            className="absolute inline-flex size-full rounded-full bg-emerald-500/20"
                                            animate={{ scale: [1, 2, 1], opacity: [0.6, 0, 0.6] }}
                                            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                                        />
                                        <motion.span
                                            className="absolute inline-flex size-7 rounded-full bg-emerald-500/30"
                                            animate={{ scale: [1, 1.5, 1], opacity: [0.75, 0, 0.75] }}
                                            transition={{ duration: 2.2, repeat: Infinity, delay: 0.3, ease: 'easeInOut' }}
                                        />
                                        <div className="relative size-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/30">
                                            <Radio className="size-3.5 stroke-[2.5]" />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-xs font-mono uppercase tracking-wider text-emerald-700 font-bold">
                                                ● Listener Aktif
                                            </span>
                                            <Badge variant="success" size="sm" className="text-[10px] py-0 px-1.5 font-bold">
                                                Online
                                            </Badge>
                                        </div>
                                        <h1 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
                                            Menerima Notifikasi Dana Masuk
                                        </h1>
                                        <p className="text-[11px] text-slate-500">
                                            Perangkat: <span className="text-slate-800 font-semibold">{session.device_name}</span>
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Telemetry Row ("Pasti Ada Jaringannya") */}
                            <div className="grid grid-cols-4 gap-2 text-center text-xs">
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                    <span className="text-[10px] text-slate-500 block font-medium flex items-center justify-center gap-1">
                                        {isCharging ? <BatteryCharging className="size-3 text-emerald-600" /> : <Battery className="size-3 text-slate-400" />}
                                        Baterai
                                    </span>
                                    <span className="font-mono font-bold text-slate-900 text-xs">
                                        {batteryLevel}%
                                    </span>
                                </div>

                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                    <span className="text-[10px] text-slate-500 block font-medium flex items-center justify-center gap-1">
                                        <Wifi className="size-3 text-emerald-600" />
                                        Sinyal
                                    </span>
                                    <span className="font-mono font-bold text-slate-900 uppercase text-xs truncate block">
                                        {networkType}
                                    </span>
                                </div>

                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                    <span className="text-[10px] text-slate-500 block font-medium flex items-center justify-center gap-1">
                                        <Zap className="size-3 text-emerald-600" />
                                        Latency
                                    </span>
                                    <span className="font-mono font-bold text-emerald-600 text-xs tabular-nums">
                                        {pingLatency} ms
                                    </span>
                                </div>

                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                    <span className="text-[10px] text-slate-500 block font-medium flex items-center justify-center gap-1">
                                        <Clock className="size-3 text-slate-400" />
                                        Heartbeat
                                    </span>
                                    <span className="font-mono text-[10px] text-slate-700 font-semibold truncate block">
                                        {lastHeartbeat}
                                    </span>
                                </div>
                            </div>

                            {/* Cashier Action Buttons */}
                            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 text-xs font-semibold"
                                    onClick={() => {
                                        playChime();
                                        speakNotification('Bel notifikasi kasir aktif.');
                                    }}
                                    leftIcon={<Volume2 className="size-3.5 text-emerald-600" />}
                                >
                                    Tes Suara Bel
                                </Button>

                                <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs"
                                    onClick={() => setIsTestModalOpen(true)}
                                    leftIcon={<Send className="size-3.5" />}
                                >
                                    Uji Notifikasi Masuk
                                </Button>
                            </div>

                            {typeof window !== 'undefined' && (window as any).WarisNative?.openNotificationSettings && (
                                <div className="p-2.5 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Bell className="size-4 text-violet-700 shrink-0" />
                                        <span className="text-[11px] text-violet-900 font-medium truncate">
                                            Akses Notifikasi Bank di HP:
                                        </span>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        className="text-xs h-7 px-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold border-violet-600 shrink-0"
                                        onClick={() => (window as any).WarisNative.openNotificationSettings()}
                                    >
                                        Buka Pengaturan
                                    </Button>
                                </div>
                            )}
                        </Card>

                        {/* LIVE CELEBRATION ALERT BANNER (Pop up when payment detected) */}
                        <AnimatePresence>
                            {liveAlertBanner && (
                                <motion.div
                                    initial={{ opacity: 0, y: -14, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                                    className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg space-y-1 relative border border-emerald-500"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="p-1.5 rounded-full bg-white/20 text-white">
                                                <Sparkles className="size-4" />
                                            </div>
                                            <span className="font-bold text-xs uppercase tracking-wider">
                                                🎉 DANA MASUK TERDETEKSI!
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setLiveAlertBanner(null)}
                                            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    </div>

                                    <div className="flex items-baseline justify-between pt-1">
                                        <div>
                                            <span className="text-2xl font-mono font-bold text-white tracking-tight">
                                                +Rp {liveAlertBanner.amount.toLocaleString('id-ID')}
                                            </span>
                                            <div className="text-xs text-emerald-100 flex items-center gap-1.5 mt-0.5">
                                                <span className="font-bold bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                                                    {liveAlertBanner.bank}
                                                </span>
                                                <span>Pengirim: {liveAlertBanner.sender}</span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] text-emerald-100 font-mono">
                                            {liveAlertBanner.time}
                                        </span>
                                    </div>

                                    {liveAlertBanner.referenceId && (
                                        <div className="text-[11px] text-white/90 pt-1 font-mono">
                                            Ref / Invoice: #{liveAlertBanner.referenceId}
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* SECTION 2: CEK TRANSAKSI MASUK */}
                        <div className="space-y-3">
                            {/* Summary Metric Cards (Clean White Cards) */}
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                                    <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 block">
                                        Dana Masuk Hari Ini
                                    </span>
                                    <span className="text-sm sm:text-lg font-bold font-mono text-emerald-600 block mt-0.5">
                                        Rp {stats.today_amount.toLocaleString('id-ID')}
                                    </span>
                                </div>
                                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                                    <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 block">
                                        Transaksi Hari Ini
                                    </span>
                                    <span className="text-sm sm:text-lg font-bold font-mono text-slate-900 block mt-0.5">
                                        {stats.today_count} Masuk
                                    </span>
                                </div>
                                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                                    <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 block">
                                        Tercocokkan
                                    </span>
                                    <span className="text-sm sm:text-lg font-bold font-mono text-violet-700 block mt-0.5">
                                        {stats.today_matched} Sukses
                                    </span>
                                </div>
                            </div>

                            {/* Section Header & Refresh */}
                            <div className="flex items-center justify-between pt-1">
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                                        <ReceiptText className="size-4 text-emerald-600" />
                                        Cek Transaksi Masuk
                                    </h2>
                                    <span className="text-[10px] text-slate-500">
                                        Menampilkan {filteredTransactions.length} dari {transactions.length} mutasi
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={fetchTransactions}
                                    disabled={isRefreshing}
                                    className="p-1.5 px-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                                >
                                    <RefreshCw className={`size-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
                                    <span>Segarkan</span>
                                </button>
                            </div>

                            {/* Search & Bank Filter Bar */}
                            <div className="space-y-2">
                                <div className="relative">
                                    <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        placeholder="Cari bank, nominal, nama pengirim, atau ref..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs transition-all"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>

                                {/* Bank Filter Chips */}
                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
                                    {['ALL', 'BCA', 'MANDIRI', 'BRI', 'QRIS', 'E-WALLET'].map((filterKey) => {
                                        const isSelected = selectedBankFilter === filterKey;
                                        return (
                                            <button
                                                key={filterKey}
                                                type="button"
                                                onClick={() => setSelectedBankFilter(filterKey)}
                                                className={`py-1 px-2.5 rounded-lg text-[11px] font-semibold shrink-0 transition-all border ${
                                                    isSelected
                                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900 shadow-2xs'
                                                }`}
                                            >
                                                {filterKey === 'ALL' ? 'Semua' : filterKey}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Transaction List Feed (Clean White Cards) */}
                            <div className="space-y-2">
                                {filteredTransactions.length === 0 ? (
                                    <div className="p-8 text-center rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
                                        <div className="size-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                                            <Clock className="size-5" />
                                        </div>
                                        <h3 className="text-xs font-bold text-slate-800">
                                            Belum Ada Transaksi Masuk
                                        </h3>
                                        <p className="text-[11px] text-slate-500 max-w-xs mx-auto leading-relaxed">
                                            Setiap notifikasi pembayaran masuk dari M-Banking atau QRIS akan langsung tampil di sini dan membunyikan bel kasir.
                                        </p>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => setIsTestModalOpen(true)}
                                            className="mt-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 text-xs"
                                            leftIcon={<Send className="size-3.5" />}
                                        >
                                            Uji Notifikasi Sekarang
                                        </Button>
                                    </div>
                                ) : (
                                    filteredTransactions.map((tx) => {
                                        const bankStyle = getBankStyle(tx.bank);
                                        const isMatched = tx.match_status === 'matched';

                                        return (
                                            <motion.div
                                                key={tx.id}
                                                initial={{ opacity: 0, y: 6 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                onClick={() => setSelectedDetailTx(tx)}
                                                className="p-3.5 rounded-2xl bg-white hover:bg-slate-50/90 border border-slate-200 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3 group"
                                            >
                                                {/* Left: Bank Pill & Sender */}
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div
                                                        className={`size-10 rounded-xl ${bankStyle.bg} ${bankStyle.text} font-bold text-xs flex items-center justify-center shrink-0 shadow-xs uppercase`}
                                                    >
                                                        {tx.bank.substring(0, 3)}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className="font-bold text-xs text-slate-900 truncate">
                                                                {tx.sender || 'Pengirim Mutasi'}
                                                            </span>
                                                            {isMatched ? (
                                                                <Badge
                                                                    variant="success"
                                                                    size="sm"
                                                                    className="text-[9px] py-0 px-1 font-bold"
                                                                >
                                                                    Tercocokkan
                                                                </Badge>
                                                            ) : (
                                                                <Badge
                                                                    variant="neutral"
                                                                    size="sm"
                                                                    className="text-[9px] py-0 px-1 bg-slate-100 text-slate-600 border-slate-200"
                                                                >
                                                                    Mutasi Bank
                                                                </Badge>
                                                            )}
                                                        </div>

                                                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                                                            <span>{tx.time_formatted || 'Baru'}</span>
                                                            <span>•</span>
                                                            <span>{tx.bank}</span>
                                                            {tx.reference_id && (
                                                                <>
                                                                    <span>•</span>
                                                                    <span className="text-violet-700 font-semibold truncate max-w-[120px]">
                                                                        #{tx.reference_id}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Right: Nominal & Arrow */}
                                                <div className="text-right shrink-0">
                                                    <span className="font-mono font-bold text-sm sm:text-base text-emerald-600 block leading-tight">
                                                        +Rp {tx.amount.toLocaleString('id-ID')}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 group-hover:text-emerald-700 transition-colors inline-flex items-center gap-0.5 justify-end mt-0.5">
                                                        <span>Detail</span>
                                                        <ChevronRight className="size-3" />
                                                    </span>
                                                </div>
                                            </motion.div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL 1: Detail Transaksi Masuk */}
            <Modal
                isOpen={Boolean(selectedDetailTx)}
                onClose={() => setSelectedDetailTx(null)}
                title="Detail Transaksi Masuk"
                description="Informasi mutasi dana masuk yang diterima oleh perangkat kasir."
            >
                {selectedDetailTx && (
                    <div className="space-y-4 text-xs">
                        {/* Big Amount Card */}
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                            <span className="text-[11px] text-emerald-800 font-semibold uppercase tracking-wider block">
                                Nominal Dana Masuk
                            </span>
                            <span className="text-2xl font-mono font-bold text-emerald-700 tracking-tight block">
                                +Rp {selectedDetailTx.amount.toLocaleString('id-ID')}
                            </span>
                            <div className="flex items-center justify-center gap-1.5 pt-1">
                                <Badge
                                    variant={selectedDetailTx.match_status === 'matched' ? 'success' : 'neutral'}
                                    size="sm"
                                >
                                    {selectedDetailTx.match_status === 'matched' ? 'Tercocokkan Otomatis' : 'Mutasi Bank Masuk'}
                                </Badge>
                            </div>
                        </div>

                        {/* Breakdown Info */}
                        <div className="divide-y divide-slate-100 rounded-xl bg-slate-50 border border-slate-200">
                            <div className="p-3 flex items-center justify-between">
                                <span className="text-slate-500">Bank / Sumber:</span>
                                <span className="font-bold text-slate-900">{selectedDetailTx.bank}</span>
                            </div>
                            <div className="p-3 flex items-center justify-between">
                                <span className="text-slate-500">Nama Pengirim:</span>
                                <span className="font-bold text-slate-900">{selectedDetailTx.sender}</span>
                            </div>
                            <div className="p-3 flex items-center justify-between">
                                <span className="text-slate-500">Waktu Diterima:</span>
                                <span className="font-mono text-slate-700">
                                    {selectedDetailTx.time_formatted} • {selectedDetailTx.date_formatted}
                                </span>
                            </div>
                            {selectedDetailTx.reference_id && (
                                <div className="p-3 flex items-center justify-between">
                                    <span className="text-slate-500">No. Referensi / Inv:</span>
                                    <span className="font-mono font-bold text-violet-700">
                                        #{selectedDetailTx.reference_id}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Raw Notification Text */}
                        {selectedDetailTx.raw_text && (
                            <div className="space-y-1">
                                <span className="text-[10px] uppercase font-bold text-slate-400">
                                    Teks Notifikasi SMS / M-Banking:
                                </span>
                                <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-mono text-[11px] leading-relaxed break-words">
                                    {selectedDetailTx.raw_text}
                                </div>
                            </div>
                        )}

                        <div className="pt-2 flex items-center justify-end gap-2">
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setSelectedDetailTx(null)}
                            >
                                Tutup
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* MODAL 2: Uji Notifikasi Dana Masuk (Cashier Friendly Test Tool) */}
            <Modal
                isOpen={isTestModalOpen}
                onClose={() => setIsTestModalOpen(false)}
                title="Uji Notifikasi Dana Masuk"
                description="Simulasikan notifikasi pembayaran masuk untuk menguji bel kasir & feed transaksi."
            >
                <form onSubmit={handleSendTestNotification} className="space-y-4 text-xs">
                    {/* Bank Selection */}
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                            Pilih Bank / E-Wallet Sumber:
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                            {bankPresets.map((b) => (
                                <button
                                    key={b}
                                    type="button"
                                    onClick={() => setTestBank(b)}
                                    className={`py-1.5 px-1 rounded-xl text-xs font-semibold border transition-all ${
                                        testBank === b
                                            ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    {b}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Quick Match with Pending Topup (if available) */}
                    {pending_topups.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-violet-50 border border-violet-200 space-y-1.5">
                            <span className="text-[10px] font-bold text-violet-800 uppercase tracking-wider block">
                                Cocokkan dengan Topup Pending:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                                {pending_topups.map((topup) => (
                                    <button
                                        key={topup.invoice_number}
                                        type="button"
                                        onClick={() => {
                                            setTestAmount(String(topup.total_pay));
                                            setTestSender('Pembeli Deposit');
                                        }}
                                        className="px-2 py-0.5 rounded-lg bg-white border border-violet-300 text-violet-900 font-mono text-[10px] font-bold hover:bg-violet-100 transition-colors"
                                    >
                                        #{topup.invoice_number}: Rp {topup.total_pay.toLocaleString('id-ID')}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Amount & Quick Chips */}
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Nominal Dana Masuk (Rp)
                        </label>
                        <Input
                            type="number"
                            value={testAmount}
                            onChange={(e) => setTestAmount(e.target.value)}
                            className="font-mono font-bold text-sm"
                            required
                        />
                        <div className="flex items-center gap-1.5 mt-1.5">
                            {[10000, 25000, 50000, 100000].map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setTestAmount(String(preset))}
                                    className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-700 hover:bg-slate-200"
                                >
                                    +{(preset / 1000).toLocaleString('id-ID')}rb
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Sender Name */}
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Nama Pengirim / Pembeli
                        </label>
                        <Input
                            type="text"
                            value={testSender}
                            onChange={(e) => setTestSender(e.target.value)}
                            placeholder="Contoh: Budi Santoso"
                            className="text-xs"
                            required
                        />
                    </div>

                    {/* Preview Bubble */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 font-mono">
                        Preview Notifikasi:
                        <div className="text-slate-900 font-semibold mt-0.5">
                            [{testBank}] Uang Masuk Rp {Number(testAmount || 0).toLocaleString('id-ID')} dari {testSender}
                        </div>
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setIsTestModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isLoading={isSendingTest}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                            leftIcon={<Send className="size-3.5" />}
                        >
                            Kirim & Cek Notifikasi
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* CONFIRM DIALOG: Unpair Device */}
            <ConfirmDialog
                isOpen={isUnpairConfirmOpen}
                title="Lepas Ikatan Perangkat Kasir?"
                message="Apakah Anda yakin ingin melepas perangkat ini? Anda perlu memasukkan kode pairing baru untuk menghubungkannya kembali."
                confirmText="Ya, Lepas Ikatan"
                cancelText="Batal"
                variant="danger"
                onConfirm={handleConfirmUnpair}
                onClose={() => setIsUnpairConfirmOpen(false)}
            />
        </div>
    );
}
