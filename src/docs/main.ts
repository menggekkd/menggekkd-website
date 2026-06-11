/**
 * /docs — Knowledge Base SPA
 * ─────────────────────────────────────────────────────────────────────────────
 * Section-aware routing under /docs.
 * Visibility: public (all), unlisted (link only), private (auth cookie)
 */
import '../site/styles/global.css'
import '../site/styles/document.css'

import { createElement } from 'react'
import { mountHeader } from '../site/components/Header.ts'
import { mountFooter } from '../site/components/Footer.ts'
import { mountReactRoot } from '../shared/react/mountReactRoot.tsx'
import { parseDocsRoute } from './routing.ts'
import { DocsApp } from './react/DocsApp.tsx'

function init(): void {
  const app = document.getElementById('app')!
  const route = parseDocsRoute(window.location.pathname)

  app.className = route.kind === 'document' ? 'doc-page' : ''
  mountHeader()
  mountFooter()
  mountReactRoot(app, createElement(DocsApp, {
    route,
    searchParams: new URLSearchParams(window.location.search),
  }))
}

init()
