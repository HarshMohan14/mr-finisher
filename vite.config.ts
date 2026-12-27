import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', plugins: [react()], resolve: { dedupe: ['three'] }, build: { rollupOptions: { input: ['index.html', 'design.html'] }, chunkSizeWarningLimit: 2000, assetsInlineLimit: 60000, modulePreload: { polyfill: false } } });
