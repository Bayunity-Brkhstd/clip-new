import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const BACKEND_PORT = process.env.BACKEND_PORT || process.env.PORT || '27889';
const BACKEND_TARGET = (process.env.BACKEND_URL || `http://127.0.0.1:${BACKEND_PORT}`).replace(/\/+$/, '');
const FRONTEND_PORT = parseInt(process.env.FRONTEND_PORT || process.env.VITE_PORT || '27888', 10);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: FRONTEND_PORT,
    strictPort: false, // Automatically tries next port if 27888 is busy
    watch: {
      ignored: ['**/dist_app/**', '**/dist_installer/**', '**/build/**', '**/venv/**']
    },
    proxy: {
      '/api': {
        target: BACKEND_TARGET,
        changeOrigin: true,
        timeout: 0,
        proxyTimeout: 0,
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res: any) => {
            if (res && !res.headersSent && typeof res.writeHead === 'function') {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                error: `Backend API server (${BACKEND_TARGET}) is not running. Start the backend with \`npm run dev\`, \`start.bat\`, or check BACKEND_URL.`,
                status: 503
              }));
            }
          });
        }
      },
      '/docs': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/redoc': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/openapi.json': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
    }
  }
})

