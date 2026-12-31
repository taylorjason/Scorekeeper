import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync, writeFileSync } from 'fs';

// Read + auto-increment build number on every build
const buildFile = new URL('./build-number.json', import.meta.url).pathname;
const buildData = JSON.parse(readFileSync(buildFile, 'utf-8')) as { build: number };
// In CI use GitHub's ever-incrementing run number; locally use the file
const BUILD_NUMBER = process.env['BUILD_NUMBER']
  ? Number(process.env['BUILD_NUMBER'])
  : (() => {
      buildData.build += 1;
      writeFileSync(buildFile, JSON.stringify(buildData) + '\n');
      return buildData.build;
    })();
const APP_VERSION = '1.0.0';
const BUILD_TIME = new Date().toISOString();
// Set only by the preview workflow. Preview builds share the live app's origin,
// so src/storage.ts gives everything they save a different name.
const PREVIEW = process.env['PREVIEW_BUILD'] === 'true';

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __BUILD_NUMBER__: BUILD_NUMBER,
    __BUILD_TIME__: JSON.stringify(BUILD_TIME),
    __PREVIEW__: PREVIEW,
  },
  plugins: [
    // Inject build info into the HTML loading screen — visible before any JS runs
    {
      name: 'inject-build-info',
      transformIndexHtml(html: string) {
        const ts = new Date(BUILD_TIME).toLocaleString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric',
          hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
        });
        return html.replace('<!--BUILD_INFO-->', `v${APP_VERSION} · build ${BUILD_NUMBER} · ${ts}`);
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallbackDenylist: [/\/dev-env\//],
      },
      manifest: {
        name: PREVIEW ? 'Scorekeeper Preview' : 'Game Night Scorekeeper',
        short_name: PREVIEW ? 'SK Preview' : 'Scorekeeper',
        description: 'Track scores and stats for game nights',
        theme_color: '#6366f1',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ]
});
