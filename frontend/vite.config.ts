import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'Paracetamol — Medication Safety & Adherence',
        short_name: 'Paracetamol',
        description:
          'Know what to take now, whether it is safe with your other medicines, and keep an offline emergency health card ready.',
        theme_color: '#A84B2B',
        background_color: '#FBF7F0',
        display: 'standalone',
        start_url: '/app/today',
        scope: '/',
        icons: [
          {
            src: '/pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Cache ONLY static app shell files. NEVER cache API, Supabase, chat, or scan responses.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/api/,
          /^\/rest/,
          /^\/auth\/v1/,
          /^\/check/,
          /^\/chat/,
          /^\/scan-prescription/,
          /^\/medicine-info/,
          /^\/evaluation/,
          /^\/health/,
        ],
        runtimeCaching: [
          {
            // Never cache Supabase REST, Auth, or RPC responses
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            // Never cache FastAPI safety checks, chatbot streams, prescription scans, or AI medicine info
            urlPattern: /\/(check|chat|chat\/stream|scan-prescription|medicine-info|evaluation|health)(\/|\?|$)/i,
            handler: 'NetworkOnly',
          },
          {
            // Never cache localhost or Render FastAPI backend responses
            urlPattern: /^https?:\/\/((localhost|127\.0\.0\.1):8000|.*\.onrender\.com)\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
});
