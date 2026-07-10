import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lifeos.app',
  appName: 'LifeOS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: ['life-os-backend-zeta.vercel.app']
  }
};

export default config;
