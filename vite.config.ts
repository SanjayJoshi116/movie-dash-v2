import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Writes dist/.vite/chunks.json ({ [chunk file]: { name, moduleIds } }, ids relative to the repo
// root with '/' separators) for scripts/check-bundle.ts, which checks what each chunk holds — the
// Vite manifest lists chunks and their imports but not their modules.
function chunkModules(): Plugin {
  let root = process.cwd()
  return {
    name: 'chunk-modules',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    generateBundle(_options, bundle) {
      const chunks: Record<string, { name: string; moduleIds: string[] }> = {}
      for (const out of Object.values(bundle)) {
        if (out.type !== 'chunk') continue
        const moduleIds = out.moduleIds
          .map((id) => (path.isAbsolute(id) ? path.relative(root, id) : id).replace(/\\/g, '/'))
          .sort()
        chunks[out.fileName] = { name: out.name, moduleIds }
      }
      this.emitFile({ type: 'asset', fileName: '.vite/chunks.json', source: JSON.stringify(chunks, null, 2) })
    },
  }
}

// antd components used on EVERY route: the app shell (App, Sidebar, TopBar, LoadingError,
// ErrorBoundary) plus Typography/Card, which Dashboard, Movies and Stats all import. Naming a
// component's public entry module here makes Rolldown move it *and its tree-shaken dependency
// closure* (rc-* helpers etc. not already in vendor-antd-core) into vendor-antd-shell, which keeps
// the entry chunk under the 500 kB limit without listing antd internals. Only add components every
// route loads: anything else here would be forced onto the landing page (scripts/check-bundle.ts
// guards it: landing size, plus a denylist of Movies/Stats-only modules on landing).
const ANTD_EVERY_ROUTE = new RegExp(
  '[\\\\/]node_modules[\\\\/]antd[\\\\/]es[\\\\/](' +
    ['layout', 'menu', 'button', 'result', 'spin', 'grid', 'badge', 'tooltip',
      'alert', 'skeleton', 'typography', 'card'].join('|') +
    ')[\\\\/]index\\.js$',
)

// The /api proxy's port: API_PORT, else 5000 (the server's default PORT). The e2e run starts its own
// API on 5100 and sets API_PORT so its Vite (port 3100) talks to that one, not to npm run dev's.
const API_PORT = (() => {
  const raw = process.env.API_PORT?.trim()
  if (!raw) return 5000
  const port = /^\d+$/.test(raw) ? Number(raw) : NaN
  if (!(port >= 1 && port <= 65535)) throw new Error(`Invalid API_PORT "${raw}": expected a whole number from 1 to 65535`)
  return port
})()

export default defineConfig({
  plugins: [react(), chunkModules()],
  server: {
    // localhost only: the /api proxy fronts an API with no auth. `npm run dev:lan` (vite --host)
    // opts in to LAN access — and through this proxy LAN devices can then use the whole API
    // (list/add/delete movies), so use it on a trusted network only. Port 5000 itself stays loopback.
    host: 'localhost',
    port: 3000,
    // Fail if the port is taken instead of moving to the next one (the e2e run passes --port 3100).
    strictPort: true,
    proxy: {
      '/api': {
        // 127.0.0.1, not localhost: Node may resolve localhost to ::1 first, missing the IPv4-only API.
        target: `http://127.0.0.1:${API_PORT}`,
        changeOrigin: true,
      },
    },
  },
  build: {
    // dist/.vite/manifest.json (+ chunks.json from chunkModules) feeds scripts/check-bundle.ts.
    manifest: true,
    // Same 500 kB limit check-bundle.ts enforces, so the Vite warning and the script agree.
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        // React and Chart.js get stable vendor chunks (long-term caching). antd as a whole is
        // deliberately NOT force-chunked: the old single vendor-antd chunk shipped every component
        // (Table, Drawer, Slider, Modal...) on the Dashboard and defeated antd's per-component
        // tree-shaking + the lazy Movies/Stats routes. Anything no group captures is left to
        // Rolldown's automatic splitting, which puts it in the route chunk that uses it.
        //
        // Each group also captures its matched modules' dependency closure (Rolldown's default,
        // like Rollup's manualChunks). A module two groups could claim goes to the higher
        // `priority`, so the chunk graph stays react <- core <- shell with no cycles.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', priority: 4, test: /[\\/]node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: 'vendor-charts', priority: 3, test: /[\\/]node_modules[\\/](chart\.js|react-chartjs-2|chartjs-chart-matrix|@kurkle[\\/]color)[\\/]/ },
            { name: 'vendor-antd-core', priority: 2, test: /[\\/]node_modules[\\/]antd[\\/]es[\\/]config-provider[\\/]index\.js$/ },
            { name: 'vendor-antd-shell', priority: 1, test: ANTD_EVERY_ROUTE },
          ],
        },
      },
    },
  },
})
