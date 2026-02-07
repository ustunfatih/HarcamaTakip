import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // Keep all third-party deps in a single vendor chunk.
            // Splitting React/runtime libs into separate manual chunks can create
            // circular init order issues across chunks in production builds.
            return 'vendor'
          }
          if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'
          if (id.includes('/components/GelecekTab')) return 'tab-gelecek'
          return undefined
        },
      },
    },
  },
})
