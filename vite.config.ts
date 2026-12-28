import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/__memo-api': {
        target: 'https://memo.fireguo.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/__memo-api/, ''),
      },
    },
  },
})
