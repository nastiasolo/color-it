import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Color It',
        short_name: 'Color It',
        description: 'Color one square a day and watch your year fill in.',
        lang: 'en',
        start_url: '/',
        display: 'standalone',
        background_color: '#fbf7ee',
        theme_color: '#fbf7ee',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // The whole app is stored on the device. Data has its own cache, see src/SignedIn.tsx.
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
    }),
  ],
});
