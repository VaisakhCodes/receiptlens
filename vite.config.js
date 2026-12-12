import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import health from './api/health.js';

function registerHealthRoute(server) {
  server.middlewares.use((request, response, next) => {
    if (request.url?.split('?')[0] === '/api/health') {
      return health(request, response);
    }

    next();
  });
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'receiptlens-local-health',
      configureServer: registerHealthRoute,
      configurePreviewServer: registerHealthRoute,
    },
  ],
});
