import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

const CHART_PACKAGES = new Set([
  'recharts',
  'victory-vendor',
  'd3-array',
  'd3-color',
  'd3-ease',
  'd3-format',
  'd3-interpolate',
  'd3-path',
  'd3-scale',
  'd3-shape',
  'd3-time',
  'd3-time-format',
])

const REACT_CORE_PACKAGES = new Set([
  'react',
  'react-dom',
  'scheduler',
  'react-is',
])

const MOTION_PACKAGES = new Set([
  'framer-motion',
  'motion-dom',
  'motion-utils',
])

function getNodeModulePackageName(id: string): string | null {
  const normalizedId = id.split('?')[0].replace(/\\/g, '/')
  const marker = '/node_modules/'
  const markerIndex = normalizedId.lastIndexOf(marker)

  if (markerIndex === -1) return null

  const packagePath = normalizedId.slice(markerIndex + marker.length)
  const segments = packagePath.split('/')

  if (!segments[0]) return null

  if (segments[0].startsWith('@') && segments[1]) {
    return `${segments[0]}/${segments[1]}`
  }

  return segments[0]
}

function getVendorChunkName(packageName: string): string {
  // Keep React/runtime foundations in one chunk to avoid brittle init ordering.
  if (REACT_CORE_PACKAGES.has(packageName)) return 'framework'
  if (MOTION_PACKAGES.has(packageName)) return 'motion'
  if (packageName === 'lucide-react') return 'icons'
  if (packageName === '@google/generative-ai') return 'ai'
  // Liquid Glass controls for the Cam style only; loaded lazily, never at startup.
  if (packageName === 'glisse') return 'glass'
  if (CHART_PACKAGES.has(packageName) || packageName.startsWith('d3-')) return 'charts'

  return 'vendor-misc'
}

type YnabProxyModule = {
  proxyRequest: (options: {
    method?: string
    url?: string
    headers?: IncomingMessage['headers']
    clientId?: string
  }) => Promise<{ status: number; headers: Record<string, string>; body: string }>
  writeNodeResponse: (
    res: ServerResponse,
    response: { status: number; headers: Record<string, string>; body: string }
  ) => void
  getClientId: (headers: IncomingMessage['headers'], fallback?: string) => string
}

let ynabProxyModulePromise: Promise<YnabProxyModule> | null = null

function getYnabProxyModule(): Promise<YnabProxyModule> {
  const ynabProxyPath = pathToFileURL(join(process.cwd(), 'server', 'ynabProxy.js')).href
  ynabProxyModulePromise ??= import(ynabProxyPath) as Promise<YnabProxyModule>
  return ynabProxyModulePromise
}

function ynabApiDevMiddleware(): Plugin {
  return {
    name: 'harcama-takip-dev-api',
    apply: 'serve' as const,
    async configureServer(server) {
      await import('dotenv/config')
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        if (req.url.startsWith('/api/auth/')) {
          const auth = await server.ssrLoadModule('/server/authHandler.js')
          const action = req.url.slice(10)
          const fn = new Map([['login',auth.handleLogin],['status',auth.handleAuthStatus],['logout',auth.handleLogout]]).get(action)
          if (!fn) return next()
          const response = Object.assign(res, {
            status(code:number) { res.statusCode = code; return response },
            json(body:unknown) { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(body)) }
          })
          await fn(req,response)
          return
        }
        const {requireAuth} = await server.ssrLoadModule('/server/authMiddleware.js')
        await requireAuth(req,res,()=>next())
      })
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url?.startsWith('/api/ynab')) {
          next()
          return
        }

        try {
          const { proxyRequest, writeNodeResponse, getClientId } = await getYnabProxyModule()
          const clientId = getClientId(req.headers, req.socket.remoteAddress)
          const response = await proxyRequest({
            method: req.method,
            url: req.url,
            headers: req.headers,
            clientId,
          })
          writeNodeResponse(res, response)
        } catch (error) {
          server.config.logger.error(error instanceof Error ? error.message : String(error))
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
          }
          res.end(JSON.stringify({ error: { name: 'DevApiError', detail: 'Local YNAB proxy failed.' } }))
        }
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    ynabApiDevMiddleware(),
    // Bundle size visualizer: run `npm run build:analyze` to generate stats.html
    // Only active when ANALYZE=true env var is set to avoid bloating normal builds
    ...(process.env.ANALYZE === 'true'
      ? [visualizer({ open: false, filename: 'stats.html', gzipSize: true, brotliSize: true })]
      : []
    ),
  ],
  build: {
    modulePreload: {
      resolveDependencies: (_filename, deps, { hostType }) => {
        if (hostType !== 'html') return deps

        // Keep lazy report/desktop features out of initial HTML modulepreload hints.
        return deps.filter(
          (dep) =>
            !dep.includes('/tab-deneysel-') &&
            !dep.includes('/tab-gelecek-') &&
            !dep.includes('/tab-yapayzeka-') &&
            !dep.includes('/charts-') &&
            !dep.includes('/motion-') &&
            !dep.includes('/ai-'),
        )
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'
          if (id.includes('/components/GelecekTab')) return 'tab-gelecek'
          if (id.includes('/components/YapayZekaTab')) return 'tab-yapayzeka'

          const packageName = getNodeModulePackageName(id)
          // Leave the Cam-only SDK in the lazy component graph instead of forcing shared React runtime into it.
          if (packageName?.startsWith('@ui-sdk/')) return undefined
          if (packageName) {
            return getVendorChunkName(packageName)
          }

          return undefined
        },
      },
    },
  },
})
