import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import http from 'node:http';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function localBackendProxyPlugin(): Plugin {
  return {
    name: 'local-backend-api-proxy',
    configureServer(server) {
      server.middlewares.use('/api', (req, res) => {
        const targetPath = req.originalUrl || `/api${req.url || ''}`;
        const proxyReq = http.request(
          {
            hostname: '127.0.0.1',
            port: 5000,
            path: targetPath,
            method: req.method,
            headers: {
              ...req.headers,
              host: '127.0.0.1:5000',
            },
          },
          (proxyRes) => {
            if (!res.headersSent) {
              res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
            }
            proxyRes.pipe(res);
          },
        );

        proxyReq.on('error', () => {
          if (!res.headersSent && !res.writableEnded) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                success: false,
                offline: true,
                message: 'Backend server is not running on port 5000.',
              }),
            );
          }
        });

        res.on('close', () => {
          if (!proxyReq.destroyed) {
            proxyReq.destroy();
          }
        });

        req.pipe(proxyReq);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      localBackendProxyPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
