// Entry point — menggekkd personal website
import './style.css'
import { mountHeader } from './components/Header.ts'
import { mountFooter } from './components/Footer.ts'
import { setupExternalLinkInterceptor } from './utils/interceptor.ts'

setupExternalLinkInterceptor()
import { i18n, getLang } from './data/i18n.ts'

import { updateSEO } from './utils/seo.ts'

// ── Mount global shell components ────────────────────────────────────────────
mountHeader()
mountFooter()

// ── Render home page content into #app ───────────────────────────────────────
const app = document.getElementById('app')!

function renderHome(): void {
  const dict = i18n[getLang()]
  
  app.className = 'home-page'
  app.innerHTML = `
    <main class="home-hero" id="home-hero">
      <div class="home-hero-content">
        <h1 class="home-title">${dict.home.title}</h1>
        <p class="home-subtitle">${dict.home.subtitle}</p>
        <div class="home-cta">
          ${dict.home.cta.map(btn => {
            const iconHtml = btn.iconClass ? `<i class="${btn.iconClass}" aria-hidden="true"></i> ` : ''
            return `<a href="${btn.href}" class="btn-${btn.variant}" id="cta-${btn.variant}">${iconHtml}${btn.label}</a>`
          }).join('')}
        </div>
      </div>
    </main>
  `

  updateSEO({
    title: '',
    description: dict.home.subtitle,
    canonicalPath: '/',
    type: 'website'
  })
}

renderHome()

// ── Listen for language changes ──────────────────────────────────────────────
window.addEventListener('language-changed', () => {
  renderHome()
})