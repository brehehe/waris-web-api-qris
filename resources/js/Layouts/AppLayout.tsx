import React, { useState, useEffect } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import {
    LayoutDashboard,
    QrCode,
    Smartphone,
    Code,
    Wallet,
    LogOut,
    Menu,
    X,
    ExternalLink,
    ChevronRight,
    CheckCircle2,
    AlertCircle,
    Volume2,
    VolumeX,
    Plus,
    Store,
    ArrowUpRight,
    Radio,
    Receipt,
    Link2,
    ArrowLeftRight,
    BarChart3,
    Layers,
    BellRing,
    FileText,
} from 'lucide-react';
import { Badge } from '../Components/ui/Badge';
import { ConfirmToastProvider, FlashToastHandler } from '../Components/ui/ConfirmAlertToast';
import { RealtimeEchoHandler } from '../Components/ui/RealtimeEchoHandler';
import { initEcho } from '../echo';

interface UserAuth {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: 'admin' | 'customer';
    balance: number;
    custom_fee: number | null;
}

interface PageProps {
    auth: {
        user: UserAuth;
    };
    flash: {
        success?: string;
        error?: string;
        message?: string;
    };
    reverb?: {
        key: string;
        host: string;
        port: number;
        scheme: string;
    };
    [key: string]: any;
}

interface AppLayoutProps {
    children: React.ReactNode;
    title?: string;
    subtitle?: string;
    breadcrumbs?: Array<{ label: string; href?: string }>;
    headerAction?: React.ReactNode;
}

export default function AppLayout({
    children,
    title,
    subtitle,
    breadcrumbs,
    headerAction,
}: AppLayoutProps) {
    const page = usePage<PageProps>();
    const { auth, flash, reverb } = page.props;
    const currentUrl = (page.url || (typeof window !== 'undefined' ? window.location.pathname : '')) || '';
    const user = auth?.user;
    const isAdmin = user?.role === 'admin';

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [incomingPaymentNotification, setIncomingPaymentNotification] = useState<{
        reference_id: string;
        amount: number;
        merchant_name?: string;
    } | null>(null);

    // Web Audio API synthetic chime
    const playSuccessChime = () => {
        if (!soundEnabled) return;
        try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.35);
        } catch (e) {
            // Audio context muted or blocked
        }
    };

    // Reverb WebSocket setup for Real-time events
    useEffect(() => {
        if (!user) return;
        const echo = initEcho(reverb);
        if (!echo) return;

        const channel = echo.private(`merchant.${user.id}`);

        channel.listen('.payment.received', (e: any) => {
            playSuccessChime();
            setIncomingPaymentNotification({
                reference_id: e.reference_id,
                amount: e.amount,
            });

            router.reload({ only: ['stats', 'balance', 'recentTransactions', 'recentMutations', 'recent_transactions', 'recent_mutations', 'recent_invoices', 'transactions', 'metrics'] });

            setTimeout(() => {
                setIncomingPaymentNotification(null);
            }, 6000);
        });

        return () => {
            echo.leave(`merchant.${user.id}`);
        };
    }, [user, reverb, soundEnabled]);

    const handleLogout = () => {
        router.post('/logout');
    };

    // Standard Enterprise Navigation Groups for Merchant aligned to Brand Titles
    const merchantNavGroups = [
        {
            title: 'OVERVIEW',
            items: [
                {
                    label: 'Dashboard',
                    href: '/dashboard',
                    icon: LayoutDashboard,
                },
            ],
        },
        {
            title: 'PEMBAYARAN',
            items: [
                {
                    label: 'Buat Tagihan',
                    href: '/dashboard/invoices',
                    icon: Receipt,
                },
                {
                    label: 'Link Bayar',
                    href: '/dashboard/payment-links',
                    icon: Link2,
                },
                {
                    label: 'Transaksi',
                    href: '/dashboard/transactions',
                    icon: ArrowLeftRight,
                },
                {
                    label: 'Analitik',
                    href: '/dashboard/analytics',
                    icon: BarChart3,
                },
            ],
        },
        {
            title: 'QRIS & HP',
            items: [
                {
                    label: 'QRIS SAYA',
                    href: '/dashboard/qris',
                    icon: QrCode,
                },
                {
                    label: 'Hp Pendamping',
                    href: '/dashboard/listeners',
                    icon: Smartphone,
                },
                {
                    label: 'Mutasi Masuk',
                    href: '/dashboard/mutations',
                    icon: BellRing,
                },
            ],
        },
        {
            title: 'SALDO & BIAYA',
            items: [
                {
                    label: 'Saldo Aktif',
                    href: '/dashboard/billing',
                    icon: Wallet,
                },
                {
                    label: 'Biaya & Cara Kerja',
                    href: '/dashboard/pricing',
                    icon: Layers,
                },
            ],
        },
        {
            title: 'DEVELOPER',
            items: [
                {
                    label: 'Integrasi',
                    href: '/dashboard/developer',
                    icon: Code,
                },
                {
                    label: 'Dokumentasi API',
                    href: '/docs',
                    icon: FileText,
                    external: true,
                },
            ],
        },
    ];

    const isItemActive = (href: string) => {
        const cleanCurrent = (currentUrl || '').split('?')[0].replace(/\/+$/, '');
        const cleanHref = href.split('?')[0].replace(/\/+$/, '');

        if (cleanCurrent === cleanHref) {
            return true;
        }

        if (
            cleanHref !== '/dashboard' &&
            cleanHref !== '/admin' &&
            cleanHref !== '/admin/dashboard' &&
            cleanCurrent.startsWith(cleanHref + '/')
        ) {
            return true;
        }

        return false;
    };

    return (
        <>
            <FlashToastHandler flash={flash} />
            <RealtimeEchoHandler
                user={user}
                reverbConfig={reverb}
                soundEnabled={soundEnabled}
                isAdmin={isAdmin}
            />
            <div className="min-h-dvh bg-slate-100/60 text-slate-900 flex font-sans selection:bg-violet-600 selection:text-white">
            {/* Desktop Fixed Left Sidebar (Exact Enterprise Style Matching Admin) */}
            <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 left-0 bg-slate-900 text-slate-300 z-50 border-r border-slate-800">
                {/* Brand Header */}
                <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
                    <Link href="/dashboard" className="flex items-center gap-2.5">
                        <img
                            src="/images/waris-logo.jpg"
                            alt="WARIS Logo"
                            className="size-8 rounded-lg object-cover border border-slate-700 shadow-xs"
                        />
                        <div className="leading-tight">
                            <span className="font-display font-bold text-white text-base tracking-tight block">
                                WARIS
                            </span>
                            <span className="text-[10px] uppercase font-semibold text-violet-400 block -mt-0.5">
                                Merchant Portal
                            </span>
                        </div>
                    </Link>
                    <Badge variant="purple" size="sm">
                        Live
                    </Badge>
                </div>

                {/* Nav Links Groups */}
                <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
                    {merchantNavGroups.map((group, gIdx) => (
                        <div key={gIdx} className="space-y-1.5">
                            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {group.title}
                            </div>
                            <nav className="space-y-0.5">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = isItemActive(item.href);

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                                                isActive
                                                    ? 'bg-violet-600 text-white font-semibold shadow-xs'
                                                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <Icon
                                                    className={`size-4 ${
                                                        isActive ? 'text-white' : 'text-slate-400'
                                                    }`}
                                                />
                                                <span>{item.label}</span>
                                            </div>
                                            {isActive && (
                                                <ChevronRight className="size-3.5 text-white/70" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    ))}

                    {/* Developer Documentation Link */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                        <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            EKSTERNAL
                        </div>
                        <Link
                            href="/docs"
                            target="_blank"
                            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
                        >
                            <div className="flex items-center gap-2.5">
                                <ExternalLink className="size-4 text-slate-400" />
                                <span>Dokumentasi API</span>
                            </div>
                            <ArrowUpRight className="size-3 text-slate-500" />
                        </Link>
                    </div>

                    {/* Android Companion Quick Info Card in Sidebar */}
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1.5">
                        <div className="flex items-center gap-2 text-white font-semibold text-[11px]">
                            <Smartphone className="size-3.5 text-violet-400" />
                            <span>Android Companion</span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                            Mendengarkan notifikasi mutasi BCA, Mandiri & BRI tanpa jeda.
                        </p>
                        <Link
                            href="/dashboard/listeners"
                            className="text-[10px] font-semibold text-violet-400 hover:text-violet-300 inline-flex items-center gap-1"
                        >
                            <span>Perangkat Kasir</span>
                            <span>→</span>
                        </Link>
                    </div>
                </div>

                {/* Sidebar Bottom / Merchant Profile & Quick Balance */}
                <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 space-y-3">
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                        <div>
                            <span className="text-[10px] text-slate-400 block font-medium">Saldo Dompet</span>
                            <span className="font-mono font-bold text-white text-xs tabular-nums">
                                Rp {(user?.balance ?? 0).toLocaleString('id-ID')}
                            </span>
                        </div>
                        <Link href="/dashboard/billing">
                            <span className="text-[10px] bg-violet-600 hover:bg-violet-700 text-white font-semibold px-2 py-1 rounded transition-colors">
                                + Topup
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="size-8 rounded-full bg-violet-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                {user?.name ? user.name.charAt(0).toUpperCase() : 'M'}
                            </div>
                            <div className="min-w-0 leading-tight">
                                <div className="text-xs font-semibold text-white truncate">
                                    {user?.name ?? 'Merchant WARIS'}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                    {user?.email ?? ''}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            aria-label="Logout"
                            title="Keluar dari Portal"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                        >
                            <LogOut className="size-4" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Mobile Sidebar Drawer */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setMobileMenuOpen(false)}
                            className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs"
                        />
                        <motion.div
                            initial={{ x: -280 }}
                            animate={{ x: 0 }}
                            exit={{ x: -280 }}
                            className="fixed top-0 bottom-0 left-0 w-72 bg-slate-900 text-slate-300 p-6 space-y-6 z-10 flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                                    <div className="flex items-center gap-2">
                                        <img
                                            src="/images/waris-logo.jpg"
                                            alt="WARIS"
                                            className="size-8 rounded-lg"
                                        />
                                        <span className="font-display font-bold text-white text-base">
                                            WARIS Portal
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => setMobileMenuOpen(false)}
                                        aria-label="Tutup menu"
                                        className="text-slate-400 hover:text-white"
                                    >
                                        <X className="size-5" />
                                    </button>
                                </div>

                                <div className="mt-6 space-y-4">
                                    {merchantNavGroups.map((group, idx) => (
                                        <div key={idx} className="space-y-1">
                                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2">
                                                {group.title}
                                            </div>
                                            {group.items.map((item) => {
                                                const isActive = isItemActive(item.href);

                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        onClick={() => setMobileMenuOpen(false)}
                                                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium ${
                                                            isActive
                                                                ? 'bg-violet-600 text-white font-semibold'
                                                                : 'text-slate-300 hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        <item.icon className="size-4" />
                                                        <span>{item.label}</span>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-rose-950/60 text-rose-300 border border-rose-800/60 text-xs font-semibold"
                            >
                                <LogOut className="size-4" />
                                <span>Keluar (Logout)</span>
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Main Content Wrapper (Shifted right by 64 = 16rem on desktop) */}
            <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
                {/* Topbar Navigation (Matching Admin Topbar) */}
                <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-40 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Buka menu navigasi"
                            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                            <Menu className="size-5" />
                        </button>

                        {/* Breadcrumbs Navigation */}
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-slate-400">Portal Merchant</span>
                            <span className="text-slate-300">/</span>
                            <span className="font-semibold text-slate-900 truncate">
                                {title || 'Dashboard'}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3">
                        {/* Live Reverb Indicator */}
                        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700">
                            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Real-time Live</span>
                        </div>

                        {/* Sound Toggle */}
                        <button
                            type="button"
                            onClick={() => setSoundEnabled(!soundEnabled)}
                            aria-label={soundEnabled ? 'Matikan Notifikasi Suara' : 'Aktifkan Notifikasi Suara'}
                            title={soundEnabled ? 'Matikan Notifikasi Suara' : 'Aktifkan Notifikasi Suara'}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        >
                            {soundEnabled ? (
                                <Volume2 className="size-4 text-slate-700" />
                            ) : (
                                <VolumeX className="size-4 text-slate-400" />
                            )}
                        </button>

                        {/* Quick Topup Pill */}
                        <Link
                            href="/dashboard/billing"
                            className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors text-xs font-semibold text-slate-700"
                        >
                            <Wallet className="size-3.5 text-violet-600" />
                            <span className="font-mono tabular-nums">
                                Rp {(user?.balance ?? 0).toLocaleString('id-ID')}
                            </span>
                            <span className="text-[10px] text-violet-600 font-bold bg-violet-100 px-1.5 py-0.5 rounded">
                                + Topup
                            </span>
                        </Link>

                        {/* Website Switcher */}
                        <Link
                            href="/"
                            target="_blank"
                            className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                            <Store className="size-3.5 text-slate-400" />
                            <span className="hidden sm:inline">Web Utama</span>
                        </Link>
                    </div>
                </header>

                {/* Subheader / Real-time Toast & Flash Alerts */}
                <div className="px-4 sm:px-6 lg:px-8 pt-4 space-y-3">
                    {/* Incoming Real-time Payment Toast */}
                    <AnimatePresence>
                        {incomingPaymentNotification && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 shadow-xs flex items-center justify-between"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                                        <CheckCircle2 className="size-5" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                                            <span>DANA MASUK TERKONFIRMASI!</span>
                                            <Badge variant="success" size="sm">
                                                Auto Reconciled
                                            </Badge>
                                        </div>
                                        <div className="text-xs text-slate-700 mt-0.5">
                                            Ref:{' '}
                                            <span className="font-mono font-semibold text-slate-900">
                                                {incomingPaymentNotification.reference_id}
                                            </span>{' '}
                                            • Nominal:{' '}
                                            <span className="font-mono font-bold text-emerald-700 tabular-nums">
                                                Rp{' '}
                                                {Number(incomingPaymentNotification.amount || 0).toLocaleString(
                                                    'id-ID'
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIncomingPaymentNotification(null)}
                                    aria-label="Tutup notifikasi"
                                    className="text-slate-400 hover:text-slate-700 p-1"
                                >
                                    <X className="size-4" />
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {flash?.success && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 shadow-2xs">
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {flash?.error && (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 shadow-2xs">
                            <AlertCircle className="size-4 shrink-0 text-rose-600" />
                            <span>{flash.error}</span>
                        </div>
                    )}
                </div>

                {/* Main Page Content */}
                <main className="p-4 sm:p-6 lg:p-8 flex-1 space-y-6">
                    {(title || headerAction) && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
                            <div>
                                {title && (
                                    <h1 className="text-xl sm:text-2xl font-bold font-display text-slate-900 tracking-tight">
                                        {title}
                                    </h1>
                                )}
                                {subtitle && (
                                    <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
                                )}
                            </div>
                            {headerAction && <div className="shrink-0">{headerAction}</div>}
                        </div>
                    )}

                    {children}
                </main>
            </div>
        </div>
    </>
);
}
