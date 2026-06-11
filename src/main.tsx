// Entry point — menggekkd personal website
import './style.css'

import type { ReactElement } from 'react'
import { mountFooter } from './site/components/Footer.ts'
import { mountHeader } from './site/components/Header.ts'
import { i18n } from './data/i18n.ts'
import { mountPublicPage } from './site/runtime/mountPublicPage.tsx'
import { SeoEffect } from './site/runtime/seo.tsx'
import { useLang } from './site/runtime/useLang.ts'
import { setupExternalLinkInterceptor } from './utils/interceptor.ts'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function HomePage(): ReactElement {
  const lang = useLang()
  const dict = i18n[lang]

  return (
    <main className="home-hero" id="home-hero">
      <SeoEffect
        title=""
        description={dict.home.subtitle}
        canonicalPath="/"
        type="website"
      />
      <div className="home-hero-content">
        <h1 className="home-title">{dict.home.title}</h1>
        <p className="home-subtitle">{dict.home.subtitle}</p>
        <div className="home-cta">
          {dict.home.cta.map(btn => (
            <a
              className={`btn-${btn.variant}`}
              href={btn.href}
              id={`cta-${btn.variant}`}
              key={btn.variant}
            >
              {btn.iconClass ? <i className={btn.iconClass} aria-hidden="true" /> : null}
              {btn.iconClass ? ' ' : null}
              {btn.label}
            </a>
          ))}
        </div>
      </div>
    </main>
  )
}

document.getElementById('app')?.classList.add('home-page')
mountPublicPage(<HomePage />)
