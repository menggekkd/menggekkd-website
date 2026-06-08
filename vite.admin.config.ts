import { defineConfig } from 'vite'
import { resolve } from 'path'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: 'https://admin.menggekkd.me/',
  publicDir: 'admin-public',
  plugins: [react()],
  build: {
    outDir: 'dist-admin',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'admin.html'),
      },
    },
  },
})
