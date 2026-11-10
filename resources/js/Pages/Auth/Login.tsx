import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { motion } from 'motion/react';
import { Lock, Mail, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { Button } from '../../Components/ui/Button';
import { Input } from '../../Components/ui/Input';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    const fillCredentials = (email: string) => {
        setData({
            email,
            password: 'password',
            remember: true,
        });
    };

    return (
        <div className="min-h-dvh bg-white text-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-violet-600 selection:text-white">
            <Head title="Masuk ke WARIS Portal" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                {/* Brand Logo */}
                <div className="text-center">
                    <Link href="/" className="inline-flex items-center gap-2.5 group">
                        <img
                            src="/images/waris-logo.jpg"
                            alt="WARIS Logo"
                            className="size-11 rounded-xl object-cover shadow-xs border border-slate-200"
                        />
                        <div className="text-left">
                            <span className="text-2xl font-bold font-display tracking-tight text-slate-900 block">
                                WARIS
                            </span>
                            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block -mt-1">
                                Web API QRIS Gateway
                            </span>
                        </div>
                    </Link>
                    <h2 className="mt-6 text-2xl font-bold font-display text-slate-900 tracking-tight text-balance">
                        Selamat Datang Kembali
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 text-pretty">
                        Masuk untuk mengelola QRIS Dinamis & Android Listener Anda
                    </p>
                </div>

                {/* Form Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className="mt-8 bg-white rounded-2xl p-7 sm:p-8 border border-slate-200 shadow-sm"
                >
                    <form onSubmit={submit} className="space-y-4">
                        <Input
                            id="email"
                            type="email"
                            label="Email Bisnis / Merchant"
                            placeholder="nama@perusahaan.com"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            error={errors.email}
                            leftIcon={<Mail className="size-4" />}
                            required
                            autoFocus
                        />

                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                label="Kata Sandi"
                                placeholder="••••••••"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                error={errors.password}
                                leftIcon={<Lock className="size-4" />}
                                rightIcon={
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                        className="text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                    </button>
                                }
                                required
                            />
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                            <label className="flex items-center gap-2 cursor-pointer text-slate-600 hover:text-slate-900 select-none">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500 size-4"
                                />
                                <span>Ingat saya di perangkat ini</span>
                            </label>
                        </div>

                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            className="w-full mt-2"
                            isLoading={processing}
                            rightIcon={<ArrowRight className="size-4" />}
                        >
                            Masuk Sekarang
                        </Button>
                    </form>

                    {/* Quick Demo Credentials for Reviewers */}
                    {/* <div className="mt-6 pt-5 border-t border-slate-100">
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Sparkles className="size-3.5 text-amber-500" />
                            Akses Cepat Demo Akun
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <button
                                type="button"
                                onClick={() => fillCredentials('merchant@waris.id')}
                                className="text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                            >
                                <span className="font-semibold block text-slate-900 text-[11px]">Merchant Demo</span>
                                <span className="text-[10px] text-slate-500 block truncate">merchant@waris.id</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => fillCredentials('admin@waris.id')}
                                className="text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
                            >
                                <span className="font-semibold block text-slate-900 text-[11px]">Super Admin</span>
                                <span className="text-[10px] text-slate-500 block truncate">admin@waris.id</span>
                            </button>
                        </div>
                    </div> */}
                </motion.div>

                {/* Registration Callout */}
                <p className="mt-6 text-center text-xs text-slate-500">
                    Belum punya akun merchant?{' '}
                    <Link
                        href="/register"
                        className="font-semibold text-violet-600 hover:text-violet-700 underline underline-offset-4 transition-colors"
                    >
                        Daftar Gratis Sekarang
                    </Link>
                </p>

                <div className="mt-3 text-center">
                    <Link
                        href="/"
                        className="text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
                    >
                        ← Kembali ke Beranda WARIS
                    </Link>
                </div>
            </div>
        </div>
    );
}
