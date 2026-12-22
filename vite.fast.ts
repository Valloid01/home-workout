// Fast test build: same app without the offline step.
import { defineConfig } from 'vite'; import react from '@vitejs/plugin-react'; import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 }, plugins: [react(), VitePWA({ disable: true })] });
