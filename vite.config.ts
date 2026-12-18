/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
      ],
      manifest: {
        name: 'LearnMalayLah — Real-Life Malaysian Malay',
        short_name: 'LearnMalayLah',
        description:
          'Formal Malay when you need it. Natural Malaysian Malay when you live it. Interactive lessons in English ↔ Malaysian Malay with offline guest progress.',
        theme_color: '#0F6B4F',
        background_color: '#FFF9EC',
        display: 'standalone',
        start_url: '/',
        lang: 'en',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Keep MP3s on Range-enabled runtime CacheFirst (Workbox precache returns 200 without 206 Range headers, which breaks iOS Safari <audio>!)
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,webp,svg,webmanifest}'],
        globIgnores: [
          'audio/**',
          '**/VoiceAuditionPage-*.js',
          '**/FeedbackLabPage-*.js',
          '**/AudioReviewPage-*.js',
          '**/audioInlineBundle-*.js',
        ],
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.*\.(?:mp3|wav|opus|ogg|m4a|webm)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'learnmalaylah-audio-v3',
              rangeRequests: true,
              cacheableResponse: {
                statuses: [0, 200],
              },
              expiration: {
                maxEntries: 300,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
  },
});
