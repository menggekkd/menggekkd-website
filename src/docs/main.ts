/**
 * docs.menggekkd.me — Knowledge Base SPA
 * ─────────────────────────────────────────────────────────────────────────────
 * Section-aware routing: /docs/slug, /blog/slug, /slug (backward compat)
 * Visibility: public (all), unlisted (link only), private (auth cookie)
 */
import '../style.css'
import '../styles/document.css'

import { createElement } from 'react'
import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountReactRoot } from '../shared/react/mountReactRoot.tsx'
import { initPublicContent } from '../shared/content/publicContent.ts'
import { renderDocumentRoute } from './documentBridge.ts'
import { parseDocsRoute } from './routing.ts'
import { DocsApp } from './react/DocsApp.tsx'

const MAIN_SITE = 'https://menggekkd.me'

function fixNavLinks(): void {
  for (const sel of ['#site-header a[href^="/"]', '.site-footer a[href^="/"]', '.nav-overlay a[href^="/"]']) {
    document.querySelectorAll(sel).forEach(a => {
      const href = a.getAttribute('href')
      if (href && href.startsWith('/') && !href.startsWith('//')) {
        a.setAttribute('href', MAIN_SITE + href)
        a.removeAttribute('target')
      }
    })
  }
}

async function init(): Promise<void> {
  const app = document.getElementById('app')!
  await initPublicContent()

  const route = parseDocsRoute(window.location.pathname)

  if (route.kind === 'document') {
    await renderDocumentRoute({
      app,
      fixNavLinks,
      route,
    })
    return
  }

  mountHeader()
  mountFooter()
  setTimeout(fixNavLinks, 0)
  mountReactRoot(app, createElement(DocsApp, {
    route,
    searchParams: new URLSearchParams(window.location.search),
  }))
}

init()
