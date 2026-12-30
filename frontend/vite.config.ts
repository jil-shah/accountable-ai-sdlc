import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { normalizePath } from 'vite'
import { defineConfig } from 'vitest/config'

const themeStyles = normalizePath(fileURLToPath(new URL('./src/styles/theme.css', import.meta.url)))

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'inline-theme-palette',
      // Keep the palette available to the bootstrap before Vite's app assets load.
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html.replace(
            '<!-- theme-palette -->',
            () => `<style>\n${readFileSync(themeStyles, 'utf8')}</style>`,
          ),
      },
      handleHotUpdate({ file, server }) {
        if (file === themeStyles) {
          server.ws.send({ type: 'full-reload' })
          return []
        }
      },
    },
  ],
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE_DIR,
  server: {
    host: '127.0.0.1',
    port: Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173),
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:' + (process.env.ACCOUNTABLE_API_PORT ?? '8000'),
    },
  },
})
