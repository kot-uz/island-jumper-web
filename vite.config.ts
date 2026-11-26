import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /<repo>/; set BASE_PATH in CI (defaults to relative paths).
const base = process.env.BASE_PATH ?? './';

export default defineConfig({
  base,
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Island Jumper',
        short_name: 'Island Jumper',
        description: 'Hold to charge, release to jump between islands.',
        lang: 'en',
        start_url: '.',
        scope: '.',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#1a2a3a',
        theme_color: '#1a2a3a',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache everything except music; the browser fetches only one music format
        // (ogg or m4a), which is cached on first play so it also works offline afterwards.
        globPatterns: ['**/*.{js,css,html,png,ttf,wav,webmanifest}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/audio\/music_bg\.(ogg|m4a)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'music', expiration: { maxEntries: 2 } },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
