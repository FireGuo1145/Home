import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/uptime-api': {
        target: 'https://uptime.fireguo.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/uptime-api/, '/api/status-page'),
      },
      '/blog-api': {
        target: 'https://blog.fireguo.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/blog-api/, '/apis/api.content.halo.run/v1alpha1'),
      },
      '/repo-api': {
        target: 'https://repo.fireguo.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/repo-api/, '/api/v1'),
      },
    },
  },
})
