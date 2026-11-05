import React, { useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import { initEcho } from '../../echo';
import { useConfirmToast } from './ConfirmAlertToast';

interface RealtimeEchoHandlerProps {
    user?: {
        id: string;
        name: string;
        email: string;
        role: 'admin' | 'customer';
        balance?: number;
    } | null;
    reverbConfig?: {
        key?: string;
        host?: string;
        port?: number | string;
        scheme?: string;
    };
    soundEnabled?: boolean;
    isAdmin?: boolean;
}

export const RealtimeEchoHandler: React.FC<RealtimeEchoHandlerProps> = ({
    user,
    reverbConfig,
    soundEnabled = true,
    isAdmin = false,
}) => {
    const { showToast } = useConfirmToast();
    const soundEnabledRef = useRef(soundEnabled);
    soundEnabledRef.current = soundEnabled;

    const playSuccessChime = () => {
        if (!soundEnabledRef.current) return;
        try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
            osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.35);
        } catch {
            // Audio context blocked by browser autoplay policy
        }
    };

    useEffect(() => {
        if (!user) return;

        const echo = initEcho(reverbConfig);
        if (!echo) return;

        const userChannelName = `merchant.${user.id}`;
        const userChannel = echo.private(userChannelName);

        // 1. Payment received on user's dynamic QRIS
        userChannel.listen('.payment.received', (e: any) => {
            playSuccessChime();
            const amountFormatted = Number(e.amount || 0).toLocaleString('id-ID');
            showToast(
                `Pembayaran QRIS ${e.reference_id || ''} sebesar Rp ${amountFormatted} (${e.bank_source || 'QRIS'}) berhasil diverifikasi otomatis!`,
                'success',
                'Dana Masuk Otomatis'
            );

            router.reload({
                only: [
                    'stats',
                    'balance',
                    'recentTransactions',
                    'recentMutations',
                    'recent_transactions',
                    'recent_mutations',
                    'transactions',
                    'mutations',
                ],
            });
        });

        // 2. Topup deposit approved & credited
        userChannel.listen('.topup.approved', (e: any) => {
            playSuccessChime();
            const amountFormatted = Number(e.amount || 0).toLocaleString('id-ID');
            const newBalFormatted = Number(e.balance || 0).toLocaleString('id-ID');
            showToast(
                `Topup saldo tiket #${e.invoice_number || ''} sebesar Rp ${amountFormatted} telah disetujui! Saldo aktif Anda sekarang Rp ${newBalFormatted}.`,
                'success',
                'Topup Saldo Berhasil'
            );

            router.reload({
                only: ['balance', 'topup_requests', 'mutations', 'stats'],
            });
        });

        // 3. Webhook delivered to merchant server
        userChannel.listen('.webhook.delivered', (e: any) => {
            const isOk =
                e.status === 'success' ||
                (Number(e.response_status) >= 200 && Number(e.response_status) < 300);
            showToast(
                `Webhook pengiriman: ${isOk ? 'Berhasil (HTTP ' + e.response_status + ')' : 'Gagal (HTTP ' + e.response_status + ')'} untuk percobaan #${e.attempt_count}`,
                isOk ? 'info' : 'warning',
                'Status Webhook'
            );

            router.reload({
                only: ['deliveries', 'webhook', 'recent_deliveries'],
            });
        });

        // 4. Companion device telemetry ping
        userChannel.listen('.device.heartbeat', (e: any) => {
            router.reload({
                only: ['devices', 'listener_devices', 'companion'],
            });
        });

        // If admin, also listen on admin channel for system-wide alerts
        let adminChannel: any = null;
        if (isAdmin || user.role === 'admin') {
            adminChannel = echo.private('admin.events');
            adminChannel.listen('.payment.received', (e: any) => {
                playSuccessChime();
                showToast(
                    `Transaksi QRIS #${e.reference_id} Rp ${Number(e.amount).toLocaleString('id-ID')} berhasil masuk di merchant!`,
                    'info',
                    'Platform Live Monitor'
                );
            });
        }

        return () => {
            echo.leave(userChannelName);
            if (adminChannel) {
                echo.leave('admin.events');
            }
        };
    }, [user?.id, reverbConfig, isAdmin]);

    return null;
};

