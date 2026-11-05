import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

declare global {
    interface Window {
        Pusher: typeof Pusher;
        Echo: Echo<'reverb'>;
    }
}

window.Pusher = Pusher;

export function initEcho(reverbConfig?: { key?: string; host?: string; port?: number | string; scheme?: string }) {
    if (typeof window === 'undefined') return null;

    if (window.Echo) return window.Echo;

    const host = reverbConfig?.host || import.meta.env.VITE_REVERB_HOST || window.location.hostname;
    const port = reverbConfig?.port || import.meta.env.VITE_REVERB_PORT || 8080;
    const scheme = reverbConfig?.scheme || import.meta.env.VITE_REVERB_SCHEME || 'http';
    const appKey = reverbConfig?.key || import.meta.env.VITE_REVERB_APP_KEY || 'waris_app_key';

    try {
        window.Echo = new Echo({
            broadcaster: 'reverb',
            key: appKey,
            wsHost: host,
            wsPort: Number(port),
            wssPort: Number(port),
            forceTLS: scheme === 'https',
            enabledTransports: ['ws', 'wss'],
            disableStats: true,
        });
        return window.Echo;
    } catch (err) {
        console.warn('Echo initialization skipped or failed:', err);
        return null;
    }
}

