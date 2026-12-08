import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      viteSingleFile(),
      {
        name: 'singlefile-docs-export',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distHtml = path.resolve(import.meta.dirname, 'dist/index.html');
          const docsDir = path.resolve(import.meta.dirname, 'docs');
          const docsHtml = path.resolve(docsDir, 'index.html');
          if (fs.existsSync(distHtml)) {
            fs.mkdirSync(docsDir, {recursive: true});
            fs.copyFileSync(distHtml, docsHtml);
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'serve-singlefile-download',
        configureServer(server) {
          server.middlewares.use('/parlo-github-index.html', (_req, res, next) => {
            const docsHtml = path.resolve(import.meta.dirname, 'docs/index.html');
            const distHtml = path.resolve(import.meta.dirname, 'dist/index.html');
            const target = fs.existsSync(docsHtml) ? docsHtml : fs.existsSync(distHtml) ? distHtml : null;
            if (!target) {
              next();
              return;
            }
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="index.html"');
            fs.createReadStream(target).pipe(res);
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
