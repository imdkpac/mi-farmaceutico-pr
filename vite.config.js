import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function builderRewritePlugin() {
  const rewrite = (req, _res, next) => {
    if (req.url) {
      const [pathname, search] = req.url.split('?');
      if (pathname === '/builder' || pathname === '/builder/') {
        req.url = '/builder.html' + (search ? `?${search}` : '');
      }
    }
    next();
  };

  return {
    name: 'builder-rewrite',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [react(), builderRewritePlugin()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
