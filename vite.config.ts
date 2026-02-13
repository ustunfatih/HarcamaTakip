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
            if (id.includes('react') || id.includes('scheduler')) return 'vendor-react'
            if (id.includes('framer-motion')) return 'vendor-motion'
            if (id.includes('recharts') || id.includes('/d3-')) return 'vendor-charts'
            if (id.includes('@google/generative-ai')) return 'vendor-ai'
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
