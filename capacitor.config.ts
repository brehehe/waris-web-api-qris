import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.waris.listener',
  appName: 'WARIS Listener',
  webDir: 'public',
  server: {
    // URL backend produksi / trial
    url: process.env.CAPACITOR_SERVER_URL || 'https://webapiqris.biz.id/companion',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#ffffff',
  },
};

export default config;

