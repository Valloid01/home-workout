import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 }, plugins: [react(), VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Home Workout', short_name: 'Workout', display: 'standalone', orientation: 'portrait', background_color: '#f8edcf', theme_color: '#14263d', start_url: './', scope: './', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, workbox: { globPatterns: ['**/*.{js,css,html,png,glb,woff2}'], maximumFileSizeToCacheInBytes: 6e6 } })] });
