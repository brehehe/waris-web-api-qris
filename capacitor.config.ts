import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.waris.listener',
  appName: 'WARIS Listener',
  webDir: 'public',
  server: {
    // URL backend Cloudflare Tunnel produksi/trial
    url: process.env.CAPACITOR_SERVER_URL || 'https://analisis.giradia.id/companion',
    cleartext: false,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#ffffff',
  },
};

export default config;

