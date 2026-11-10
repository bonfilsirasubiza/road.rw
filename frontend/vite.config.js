import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const apiProxy = (target) => ({
  target,
  changeOrigin: true
})

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Split the big vendor libraries out of the app chunk. Without this,
        // the public landing page ships the admin, provider and organisation
        // portals in one ~1.5 MB bundle, because everything is statically
        // imported from the route table and the browser downloads it all to
        // render a marketing page.
        //
        // `manualChunks` by node_modules package keeps the split stable and
        // cacheable: a change to application code does not invalidate the
        // vendor chunk.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          icons: ['lucide-react'],
        },
      },
    },
    // Report the real remaining size rather than warning on every chunk; the
    // app chunk is still the one to watch after splitting.
    chunkSizeWarningLimit: 700,
  },
  server: {
    // Bind IPv4 loopback explicitly. Without this, `localhost` is resolved by
    // Node during listen and on Windows resolves to ::1 first, so the server
    // ends up reachable on IPv6 only and browsers/tools that use 127.0.0.1 get
    // ERR_CONNECTION_REFUSED.
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // Build output directories live inside the project root, so chokidar was
    // watching tens of thousands of generated image assets. A single locked
    // file (Windows returns EBUSY while another handle holds it) surfaced as an
    // unhandled watcher `error` event and killed the dev server with no stack
    // pointing at the cause. None of it is ever served, so drop it.
    // `tools/` holds the puppeteer audit scripts, which are rewritten while the
    // server runs — same EBUSY, same crash, same reason to ignore them.
    watch: {
      ignored: ['**/dist*/**', '**/.git/**', '**/tools/**'],
    },
    proxy: {
      '/api': apiProxy('http://localhost:8080'),
      '/uploads': apiProxy('http://localhost:8080'),
      '/ws': { target: 'ws://localhost:8080', ws: true, changeOrigin: true }
    }
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': apiProxy('http://localhost:8080'),
      '/uploads': apiProxy('http://localhost:8080'),
      '/ws': { target: 'ws://localhost:8080', ws: true, changeOrigin: true }
    }
  }
})