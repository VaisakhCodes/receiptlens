import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import extract from './api/extract.js';
import health from './api/health.js';

function registerApiRoutes(server) {
  const { mode, envDir } = server.config;
  const { GEMINI_API_KEY } = loadEnv(mode, envDir, 'GEMINI_API_KEY');
  if (GEMINI_API_KEY) process.env.GEMINI_API_KEY = GEMINI_API_KEY;

  server.middlewares.use((request, response, next) => {
    const path = request.url?.split('?')[0];
    if (path === '/api/health') return health(request, response);
    if (path === '/api/extract') return extract(request, response).catch(next);

    next();
  });
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'receiptlens-local-api',
      configureServer: registerApiRoutes,
      configurePreviewServer: registerApiRoutes,
    },
  ],
});
