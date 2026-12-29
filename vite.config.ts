/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function resolveGitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

export default defineConfig({
  define: {
    __APP_COMMIT__: JSON.stringify(resolveGitCommit()),
    __APP_BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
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
        name: 'LearnMalayLah — Real-Life Malay',
        short_name: 'LearnMalayLah',
        description:
          'Formal Malay when you need it. Natural everyday Malay when you live it. Interactive lessons in English ↔ Malay with offline progress.',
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
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Keep MP3s on Range-enabled runtime CacheFirst (Workbox precache returns 200 without 206 Range headers, which breaks iOS Safari <audio>!)
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,webp,svg,webmanifest}'],
        globIgnores: [
          'audio/**',
          'ai/ort/**',
          '**/VoiceAuditionPage-*.js',
          '**/FeedbackLabPage-*.js',
          '**/AudioReviewPage-*.js',
          '**/AdminPage-*.js',
          '**/audioInlineBundle-*.js',
        ],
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
              cacheName: 'learnmalaylah-audio-v4',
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
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 40,
            },
            {
              name: 'vendor-firebase',
              test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/,
              priority: 35,
            },
            {
              name: 'vendor-icons',
              test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
              priority: 30,
            },
            {
              name: 'curriculum-en-ms-ch1',
              test: /[\\/]src[\\/]curriculum[\\/]courses[\\/](en-ms-unit|en-ms-listening|chapter1-reading)/,
              priority: 25,
            },
            {
              name: 'curriculum-en-ms-ch2',
              test: /[\\/]src[\\/]curriculum[\\/]courses[\\/]en-ms-chapter2/,
              priority: 25,
            },
            {
              name: 'curriculum-ms-en-ch1',
              test: /[\\/]src[\\/]curriculum[\\/]courses[\\/](ms-en-unit|ms-en-listening)/,
              priority: 25,
            },
            {
              name: 'curriculum-ms-en-ch2',
              test: /[\\/]src[\\/]curriculum[\\/]courses[\\/]ms-en-chapter2/,
              priority: 25,
            },
            {
              name: 'curriculum-meta',
              test: /[\\/]src[\\/]curriculum[\\/](audioManifest|speakingExercises)/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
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
