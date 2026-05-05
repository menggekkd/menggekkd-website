import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main:      resolve(__dirname, 'index.html'),
        portfolio: resolve(__dirname, 'portfolio.html'),
        document:  resolve(__dirname, 'document.html'),
        about:     resolve(__dirname, 'about.html'),
        contact:   resolve(__dirname, 'contact.html'),
        '404':     resolve(__dirname, '404.html'),
        redirect:  resolve(__dirname, 'redirect.html'),
        'age-gate': resolve(__dirname, 'age-gate.html'),
        illustrations: resolve(__dirname, 'works/illustrations.html'),
        '3d':      resolve(__dirname, 'works/3d.html'),
        videos:    resolve(__dirname, 'works/videos.html'),
      },

    },
  },
})
