import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { adminBackendVitePlugin } from './server/adminBackend.mjs';

export default defineConfig({
  plugins: [adminBackendVitePlugin(), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_PHP_BACKEND_URL || 'http://localhost:8080',
        changeOrigin: true,
      },
      '/arquivos': {
        target: process.env.VITE_PHP_BACKEND_URL || 'http://localhost:8080',
        changeOrigin: true,
      },
      '/assets': {
        target: process.env.VITE_PHP_BACKEND_URL || 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../src/themes/BaseV2/assets/react-dist',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      output: {
        entryFileNames: 'js/mapas-react.js',
        chunkFileNames: 'js/[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'css/mapas-react.css';
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
});

