import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, /api and /socket.io are proxied to the Node server so the
// browser only ever talks to one origin (no CORS headaches).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': { target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000', changeOrigin: true },
      '/socket.io': { target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000', ws: true },
    },
  },
});
