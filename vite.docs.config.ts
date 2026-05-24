import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  publicDir: 'docs-public',
  build: {
    outDir: 'dist-docs',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'docs/index.html'),
      },
    },
  },
})
