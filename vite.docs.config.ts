import { defineConfig } from 'vite'
import { resolve } from 'path'
import react from '@vitejs/plugin-react'

export default defineConfig({
  publicDir: 'docs-public',
  plugins: [react()],
  build: {
    outDir: 'dist-docs',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'docs/index.html'),
      },
    },
  },
})
