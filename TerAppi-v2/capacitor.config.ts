import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'pl.maciej.dzienniczek',
  appName: 'Dzienniczek',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      iconColor: '#63C7C3',
    },
  },
};

export default config;
