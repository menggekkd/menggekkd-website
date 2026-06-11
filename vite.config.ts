import { defineConfig } from 'vite'
import { resolve } from 'path'
import react from '@vitejs/plugin-react'
import Sitemap from 'vite-plugin-sitemap'

export const SITEMAP_DYNAMIC_ROUTES: string[] = []

const SITEMAP_EXCLUDE_ROUTES = [
  '/404',
  '/redirect',
  '/document',
  '/age-gate',
  '/privacy-policy',
  '/admin',
  '/docs',
]

export default defineConfig({
  plugins: [
    react(),
    Sitemap({
      hostname: 'https://menggekkd.me',
      exclude: SITEMAP_EXCLUDE_ROUTES,
      dynamicRoutes: SITEMAP_DYNAMIC_ROUTES,
    })
  ],
  build: {
    rollupOptions: {
      input: {
        main:      resolve(__dirname, 'index.html'),
        portfolio: resolve(__dirname, 'portfolio.html'),
        document:  resolve(__dirname, 'document.html'),
        about:     resolve(__dirname, 'about.html'),
        contact:   resolve(__dirname, 'contact.html'),
        admin:     resolve(__dirname, 'admin/index.html'),
        docs:      resolve(__dirname, 'docs/index.html'),
        '404':     resolve(__dirname, '404.html'),
        redirect:  resolve(__dirname, 'redirect.html'),
        'age-gate': resolve(__dirname, 'age-gate.html'),
        illustrations: resolve(__dirname, 'works/illustrations.html'),
        '3d':      resolve(__dirname, 'works/3d.html'),
        videos:    resolve(__dirname, 'works/videos.html'),
        'privacy-policy': resolve(__dirname, 'privacy-policy.html'),
      },

    },
  },
})
