import { readFileSync } from 'node:fs';
import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** Versão do app (SemVer), lida do package.json e exibida em Configurações. */
export const APP_VERSION: string = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
).version;

/** Endereço de publicação no GitHub Pages (`npm run build:pages`). */
export const PAGES_BASE = '/itsrayssa-system/';

/**
 * O GitHub Pages não conhece as rotas do app: um link direto como
 * `/itsrayssa-system/alunos/123` cairia num 404. A cópia do index.html como
 * 404.html carrega o app, que lê a URL e abre a tela certa.
 */
function pagesFallback(): Plugin {
  return {
    name: 'itsrayssa:pages-404',
    apply: 'build',
    async writeBundle(options) {
      const dir = options.dir ?? 'dist-pages';
      await copyFile(join(dir, 'index.html'), join(dir, '404.html'));
    },
  };
}

/**
 * Os dados ficam só no aparelho (IndexedDB). O service worker guarda apenas
 * os arquivos do app, para abrir sem internet; nunca guarda nem envia dados.
 * O modo `pages` gera o build do GitHub Pages em `dist-pages/`.
 */
export default defineConfig(({ mode }) => {
  const pages = mode === 'pages';
  const base = pages ? PAGES_BASE : '/';
  return {
    base,
    define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
    build: pages ? { outDir: 'dist-pages', emptyOutDir: true } : {},
    server: { port: 5180, strictPort: true },
    plugins: [
      react(),
      ...(pages ? [pagesFallback()] : []),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['icons/icon.svg', 'icons/favicon.svg'],
        manifest: {
          id: base,
          name: 'ItsRayssa System',
          short_name: 'ItsRayssa',
          description: 'Acompanhamento de alunos, aulas e mensalidades.',
          lang: 'pt-BR',
          theme_color: '#4f46e5',
          background_color: '#f5f6fa',
          display: 'standalone',
          start_url: base,
          scope: base,
          icons: [
            {
              src: 'icons/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: 'icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2}'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
  };
});
