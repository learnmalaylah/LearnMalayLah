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
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,webp,svg,webmanifest,mp3,wav,opus,ogg}'],
        globIgnores: ['audio/samples/**', '**/VoiceAuditionPage-*.js', 'ai/ort/**'],
        runtimeCaching: [
          {
            // Privacy & security: never cache authenticated speech requests, transcripts, or quota checks.
            urlPattern: /\/(?:transcribe|quota|asr\/)/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/audio\/.*\.(?:mp3|wav|opus|ogg|m4a|webm)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'learnmalaylah-audio-v1',
              expiration: {
                maxEntries: 250,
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
    proxy: {
      // Dev-only same-origin routes to the local Malaysian Whisper dev servers (ai/asr/serve.py).
      '/asr/base': { target: 'http://127.0.0.1:8765', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/asr\/base/, '') },
      '/asr/small': { target: 'http://127.0.0.1:8766', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/asr\/small/, '') },
    },
  },
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      // Dev-only same-origin routes to the local Malaysian Whisper dev servers (ai/asr/serve.py).
      '/asr/base': { target: 'http://127.0.0.1:8765', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/asr\/base/, '') },
      '/asr/small': { target: 'http://127.0.0.1:8766', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/asr\/small/, '') },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
  },
});
