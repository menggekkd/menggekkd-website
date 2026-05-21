// Entry point — menggekkd personal website
import './style.css'
import { mountHeader } from './components/Header.ts'
import { mountFooter } from './components/Footer.ts'
import { setupExternalLinkInterceptor } from './utils/interceptor.ts'
import { createButton } from './components/Button.ts'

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
  app.innerHTML = ''

  const main = document.createElement('main')
  main.className = 'home-hero'
  main.id = 'home-hero'

  const content = document.createElement('div')
  content.className = 'home-hero-content'

  const title = document.createElement('h1')
  title.className = 'home-title'
  title.textContent = dict.home.title

  const subtitle = document.createElement('p')
  subtitle.className = 'home-subtitle'
  subtitle.textContent = dict.home.subtitle

  const ctaRow = document.createElement('div')
  ctaRow.className = 'home-cta'

  dict.home.cta.forEach(btn => {
    ctaRow.appendChild(createButton({
      variant: btn.variant,
      label: btn.label,
      iconClass: btn.iconClass,
      href: btn.href,
      id: `cta-${btn.variant}`,
    }))
  })

  content.append(title, subtitle, ctaRow)
  main.appendChild(content)
  app.appendChild(main)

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