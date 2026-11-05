import React, { useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import {
    LayoutDashboard,
    Users,
    CheckSquare,
    Sliders,
    LogOut,
    Menu,
    X,
    ExternalLink,
    ChevronRight,
    Shield,
    Volume2,
    VolumeX,
    CheckCircle2,
    AlertCircle,
    Store,
    ArrowUpRight,
    Receipt,
    Link2,
    ArrowLeftRight,
    BarChart3,
    QrCode,
    Smartphone,
    BellRing,
    Wallet,
    Layers,
    Code,
    FileText,
} from 'lucide-react';
import { Badge } from '../Components/ui/Badge';
import { ConfirmToastProvider, FlashToastHandler } from '../Components/ui/ConfirmAlertToast';
import { RealtimeEchoHandler } from '../Components/ui/RealtimeEchoHandler';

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
    [key: string]: any;
}

interface AdminLayoutProps {
    children: React.ReactNode;
    title?: string;
    subtitle?: string;
    breadcrumbs?: Array<{ label: string; href?: string }>;
    headerAction?: React.ReactNode;
}

export default function AdminLayout({
    children,
    title,
    subtitle,
    breadcrumbs,
    headerAction,
}: AdminLayoutProps) {
    const page = usePage<PageProps>();
    const { auth, flash } = page.props;
    const currentUrl = (page.url || (typeof window !== 'undefined' ? window.location.pathname : '')) || '';
    const user = auth?.user;

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);

    const handleLogout = () => {
        router.post('/logout');
    };

    const navGroups = [
        {
            title: 'OVERVIEW',
            items: [
                {
                    label: 'Dashboard',
                    href: '/admin/dashboard',
                    icon: LayoutDashboard,
                },
            ],
        },
        {
            title: 'PEMBAYARAN',
            items: [
                {
                    label: 'Buat Tagihan',
                    href: '/admin/invoices',
                    icon: Receipt,
                },
                {
                    label: 'Link Bayar',
                    href: '/admin/payment-links',
                    icon: Link2,
                },
                {
                    label: 'Transaksi',
                    href: '/admin/transactions',
                    icon: ArrowLeftRight,
                },
                {
                    label: 'Analitik',
                    href: '/admin/analytics',
                    icon: BarChart3,
                },
            ],
        },
        {
            title: 'QRIS & HP',
            items: [
                {
                    label: 'QRIS SAYA',
                    href: '/admin/settings',
                    icon: QrCode,
                },
                {
                    label: 'Hp Pendamping',
                    href: '/admin/mobile-companion',
                    icon: Smartphone,
                },
                {
                    label: 'Mutasi Masuk',
                    href: '/admin/mutations',
                    icon: BellRing,
                },
            ],
        },
        {
            title: 'SALDO & BIAYA',
            items: [
                {
                    label: 'Saldo Aktif',
                    href: '/admin/topups',
                    icon: Wallet,
                },
                {
                    label: 'Biaya & Cara Kerja',
                    href: '/admin/pricing',
                    icon: Layers,
                },
            ],
        },
        {
            title: 'DEVELOPER',
            items: [
                {
                    label: 'Integrasi',
                    href: '/admin/merchants',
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
                reverbConfig={page.props.reverb}
                soundEnabled={soundEnabled}
                isAdmin={true}
            />
            <div className="min-h-dvh bg-slate-100/60 text-slate-900 flex font-sans selection:bg-violet-600 selection:text-white">
            {/* Desktop Fixed Left Sidebar (Standard Enterprise Admin Style) */}
            <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 left-0 bg-slate-900 text-slate-300 z-50 border-r border-slate-800">
                {/* Brand Header */}
                <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
                    <Link href="/admin/dashboard" className="flex items-center gap-2.5">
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
                                Admin Console
                            </span>
                        </div>
                    </Link>
                    <Badge variant="danger" size="sm">
                        Super
                    </Badge>
                </div>

                {/* Nav Links */}
                <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
                    {navGroups.map((group, gIdx) => (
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

                    {/* Developer Docs Link */}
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
                </div>

                {/* Sidebar Bottom / Admin Profile */}
                <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="size-8 rounded-full bg-violet-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                            </div>
                            <div className="min-w-0 leading-tight">
                                <div className="text-xs font-semibold text-white truncate">
                                    {user?.name ?? 'Super Administrator'}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                    {user?.email ?? 'admin@waris.id'}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            aria-label="Logout"
                            title="Keluar dari Admin Console"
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
                                            WARIS Admin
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
                                    {navGroups.map((group, idx) => (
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
                {/* Topbar Navigation (Standard Admin Topbar) */}
                <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-40 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Buka menu admin"
                            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                            <Menu className="size-5" />
                        </button>

                        {/* Breadcrumbs or Title */}
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-slate-400">Admin Console</span>
                            <span className="text-slate-300">/</span>
                            <span className="font-semibold text-slate-900 truncate">
                                {title || 'Overview'}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Audio Chime Notification Toggle */}
                        <button
                            type="button"
                            onClick={() => setSoundEnabled(!soundEnabled)}
                            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                soundEnabled
                                    ? 'text-violet-600 bg-violet-50 hover:bg-violet-100 border border-violet-200'
                                    : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
                            }`}
                            title={soundEnabled ? 'Notifikasi Suara Aktif' : 'Notifikasi Suara Dibisukan'}
                        >
                            {soundEnabled ? (
                                <Volume2 className="size-4 text-violet-600" />
                            ) : (
                                <VolumeX className="size-4 text-slate-400" />
                            )}
                            <span className="hidden md:inline">{soundEnabled ? 'Suara ON' : 'Mute'}</span>
                        </button>

                        {/* System Status Pill */}
                        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600">
                            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Reverb Live</span>
                        </div>

                        {/* Website Switcher */}
                        <Link
                            href="/"
                            target="_blank"
                            className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                            <Store className="size-3.5 text-slate-400" />
                            <span className="hidden sm:inline">Lihat Web Utama</span>
                        </Link>
                    </div>
                </header>

                {/* Subheader / Flash Alerts */}
                <div className="px-4 sm:px-6 lg:px-8 pt-4 space-y-3">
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

                {/* Page Content */}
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

