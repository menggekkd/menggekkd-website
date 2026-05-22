import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  base: 'https://admin.menggekkd.me/',
  publicDir: 'admin-public',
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
