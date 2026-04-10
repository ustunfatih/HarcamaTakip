import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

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
  if (packageName === 'pdfmake') return 'pdf'
  if (CHART_PACKAGES.has(packageName) || packageName.startsWith('d3-')) return 'charts'

  return 'vendor-misc'
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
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

        // Keep lazy tabs out of initial HTML modulepreload hints.
        return deps.filter(
          (dep) =>
            !dep.includes('/tab-deneysel-') &&
            !dep.includes('/tab-gelecek-') &&
            !dep.includes('/tab-yapayzeka-'),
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
          if (packageName) {
            return getVendorChunkName(packageName)
          }

          return undefined
        },
      },
    },
  },
})
