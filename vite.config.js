import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

function githubPages404() {
  return {
    name: 'github-pages-404',
    closeBundle() {
      const dist = resolve(fileURLToPath(new URL('./dist', import.meta.url)));
      const idx = resolve(dist, 'index.html');
      if (existsSync(idx)) copyFileSync(idx, resolve(dist, '404.html'));
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), githubPages404()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('maplibre-gl')) return 'vendor-maps';
          if (id.includes('@xyflow')) return 'vendor-flow';
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
          if (id.includes('@tanstack')) return 'vendor-tanstack';
          if (id.includes('msw') || id.includes('@mswjs')) return 'vendor-msw';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'vendor-core';
        },
      },
    },
  },
});
