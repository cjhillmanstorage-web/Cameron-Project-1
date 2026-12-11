import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  root: path.resolve(import.meta.dirname),
  base: './',
  envDir: path.resolve(import.meta.dirname, '..'),
  server: {
    port: 5173,
    allowedHosts: true, // cloudflared tunnel hostnames
    proxy: { '/api': 'http://localhost:3001' },
    fs: { allow: [path.resolve(import.meta.dirname, '..')] },
  },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' },
});
