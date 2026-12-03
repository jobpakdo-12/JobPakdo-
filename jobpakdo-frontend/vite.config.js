import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/** Writes robots.txt at build time, pointing search engines to the API's sitemap. */
function robotsTxt(apiUrl) {
  return {
    name: 'jobpakdo-robots',
    apply: 'build',
    generateBundle() {
      const origin = (apiUrl || '').replace(/\/api\/?$/, '')
      const lines = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /seeker/',
        'Disallow: /employer/',
        'Disallow: /admin/',
        'Disallow: /messages',
        'Disallow: /invoice/',
        'Disallow: /verify-email',
        'Disallow: /reset-password',
      ]
      if (origin.startsWith('http')) lines.push('', `Sitemap: ${origin}/sitemap.xml`)
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: lines.join('\n') + '\n' })
    },
  }
}

function requireHostedApi(apiUrl) {
  let api
  try {
    api = new URL(apiUrl)
  } catch {
    throw new Error('Set VITE_API_URL to the hosted Laravel API URL ending in /api.')
  }
  const isLocal = /^(localhost|127(?:\.|$)|\[::1\])/.test(api.hostname)
  if (isLocal || api.protocol !== 'https:' || !/\/api\/?$/.test(api.pathname) || api.username || api.password || api.search || api.hash) {
    throw new Error('VITE_API_URL must use a hosted HTTPS Laravel API ending in /api.')
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (command === 'build' && (process.env.VERCEL === '1' || mode === 'release')) {
    requireHostedApi(env.VITE_API_URL)
  }
  return {
    plugins: [react(), robotsTxt(env.VITE_API_URL)],
    build: {
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('recharts') || id.includes('d3-')) return 'charts-vendor';
              if (id.includes('lucide-react')) return 'icons-vendor';
              if (id.includes('react-router')) return 'router-vendor';
              if (id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) return 'react-vendor';
              return 'vendor';
            }
          },
        },
      },
    },
  }
})
