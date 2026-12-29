import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Chat privado',
        short_name: 'Chat',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: '/',
        theme_color: '#0b141a',
        background_color: '#0b141a',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      // So o shell entra no cache. API e midia sempre da rede (online-first).
      workbox: {
        globPatterns: ['**/*.{js,css,html,png}'],
        importScripts: ['push-sw.js'],
      },
    }),
  ],
  server: { port: 5173, host: true },
});
