import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { vibeDesign } from 'vibe-design/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Garde le theme deja choisi (`aynalytics:theme`) et les filtres (`aynalytics:filters`).
    vibeDesign({ app: 'aynalytics', themeKey: 'aynalytics:theme', storagePrefix: 'aynalytics' }),
  ],
  server: {
    port: 5180,
    proxy: { '/api': 'http://localhost:8081' },
  },
  build: {
    chunkSizeWarningLimit: 800,
  },
});
