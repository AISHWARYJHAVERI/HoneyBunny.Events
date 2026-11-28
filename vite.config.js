import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Large libraries go into their own files. They rarely change, so browsers keep them
// cached across our deploys and only download the (small) app code again.
function vendorChunk(id) {
  if (!id.includes('node_modules')) return undefined
  if (/[\/]node_modules[\/](@firebase[\/]firestore|firebase[\/]firestore)/.test(id)) return 'firebase-db'
  if (/[\/]node_modules[\/](@firebase|firebase)[\/]/.test(id)) return 'firebase-core'
  if (/[\/]node_modules[\/](react|react-dom|scheduler|react-router|react-router-dom)[\/]/.test(id)) return 'react'
  return undefined
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rolldownOptions: { output: { manualChunks: vendorChunk } },
  },
})
