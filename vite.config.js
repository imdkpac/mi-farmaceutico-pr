import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { PUBLIC_HTML_ROUTES, applyRouteMetaToHtml } from './src/seo/routeMeta.js';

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

function routeHtmlPlugin() {
  const previewRewrite = (req, _res, next) => {
    if (req.url) {
      const [pathname, search] = req.url.split('?');
      const shells = {
        '/servicios': '/servicios/index.html',
        '/servicios/': '/servicios/index.html',
        '/guia': '/guia/index.html',
        '/guia/': '/guia/index.html',
        '/aprende': '/aprende/index.html',
        '/aprende/': '/aprende/index.html',
        '/guias/influenza': '/guias/influenza/index.html',
        '/guias/influenza/': '/guias/influenza/index.html',
      };
      if (shells[pathname]) {
        req.url = shells[pathname] + (search ? `?${search}` : '');
      }
    }
    next();
  };

  return {
    name: 'route-html',
    configurePreviewServer(server) {
      server.middlewares.use(previewRewrite);
    },
    writeBundle(options) {
      const dist = options.dir || path.resolve('dist');
      const indexPath = path.join(dist, 'index.html');
      const html = fs.readFileSync(indexPath, 'utf8');
      for (const routePath of PUBLIC_HTML_ROUTES) {
        const next = applyRouteMetaToHtml(html, routePath);
        if (routePath === '/') {
          fs.writeFileSync(indexPath, next);
          continue;
        }
        const dir = path.join(dist, routePath.slice(1));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), next);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), builderRewritePlugin(), routeHtmlPlugin()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
