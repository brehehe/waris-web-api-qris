import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { motion } from 'motion/react';
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight, Zap } from 'lucide-react';
import { Button } from '../../Components/ui/Button';
import { Input } from '../../Components/ui/Input';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <div className="min-h-dvh bg-white text-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-violet-600 selection:text-white">
            <Head title="Pendaftaran Merchant - WARIS" />

            <div className="sm:mx-auto sm:w-full sm:max-w-xl">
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
                    <h2 className="mt-6 text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight text-balance">
                        Mulai Integrasi QRIS Dinamis Flat-Fee
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-500 text-pretty">
                        Hemat biaya MDR perbankan dengan sistem EMVCo MPM dan Android Listener real-time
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
                            id="name"
                            type="text"
                            label="Nama Lengkap / Nama Bisnis"
                            placeholder="PT Digital Solusi Nusantara"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            error={errors.name}
                            leftIcon={<User className="size-4" />}
                            required
                            autoFocus
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                id="email"
                                type="email"
                                label="Email Bisnis"
                                placeholder="owner@bisnis.com"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                error={errors.email}
                                leftIcon={<Mail className="size-4" />}
                                required
                            />

                            <Input
                                id="phone"
                                type="tel"
                                label="Nomor WhatsApp"
                                placeholder="081234567890"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                error={errors.phone}
                                leftIcon={<Phone className="size-4" />}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                label="Kata Sandi"
                                placeholder="Min. 8 karakter"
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

                            <Input
                                id="password_confirmation"
                                type={showPassword ? 'text' : 'password'}
                                label="Konfirmasi Kata Sandi"
                                placeholder="Ulangi kata sandi"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                error={errors.password_confirmation}
                                leftIcon={<Lock className="size-4" />}
                                required
                            />
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 space-y-1">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                <Zap className="size-3.5 text-amber-500" />
                                <span>Benefit Pendaftaran Instan:</span>
                            </div>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pl-4 list-disc text-[11px] text-slate-600">
                                <li>Tanpa biaya langganan bulanan</li>
                                <li>API Key & Secret langsung aktif</li>
                                <li>Multi-QRIS & Android Listener siap pakai</li>
                                <li>Webhook HMAC-SHA256 signature</li>
                            </ul>
                        </div>

                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            className="w-full mt-3"
                            isLoading={processing}
                            rightIcon={<ArrowRight className="size-4" />}
                        >
                            Buat Akun Merchant Gratis
                        </Button>
                    </form>
                </motion.div>

                <p className="mt-6 text-center text-xs text-slate-500">
                    Sudah memiliki akun?{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-violet-600 hover:text-violet-700 underline underline-offset-4 transition-colors"
                    >
                        Masuk di Sini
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
