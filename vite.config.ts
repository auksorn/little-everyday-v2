import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export const APP_BASE = '/little-everyday-v2/'
const THEME_COLOR = '#f3ecdf'

export default defineConfig({
  base: APP_BASE,
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: APP_BASE,
        name: 'ของจด · little everyday v2',
        short_name: 'ของจด',
        description:
          'สมุดกระเป๋าสำหรับเรื่องเล็ก ๆ ในวัน — ซื้อของ สิ่งที่ต้องทำ และโน้ต เก็บในเครื่อง ใช้งานออฟไลน์ได้',
        lang: 'th',
        dir: 'ltr',
        start_url: APP_BASE,
        scope: APP_BASE,
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: THEME_COLOR,
        theme_color: THEME_COLOR,
        categories: ['productivity', 'lifestyle', 'utilities'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2,webmanifest}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: `${APP_BASE}index.html`,
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { port: 5173, strictPort: false },
  preview: { port: 4173, strictPort: false },
  build: { target: 'es2022' },
})
