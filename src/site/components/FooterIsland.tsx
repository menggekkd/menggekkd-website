import type { ReactElement } from 'react'
import { i18n, setLang, type Lang } from '../../data/i18n.ts'
import { useLang } from '../runtime/useLang.ts'
import { getPlatformIcon } from '../../utils/platform.ts'
import { toggleNavigation } from './Navigation.ts'

const LANGUAGE_OPTIONS: Array<{ lang: Lang; label: string; ariaLabel: string }> = [
  { lang: 'en', label: 'EN', ariaLabel: 'English' },
  { lang: 'zh', label: '中', ariaLabel: '中文' },
]

export function FooterIsland(): ReactElement {
  const lang = useLang()
  const dict = i18n[lang]

  return (
    <div className="footer-inner">
      <div className="footer-row footer-row--top">
        <button className="footer-nav-toggle" type="button" aria-label={dict.footer.openNav} onClick={toggleNavigation}>
          <i className="fa-solid fa-bars" aria-hidden="true" />
        </button>

        <div className="footer-socials">
          {dict.social.map(link => (
            <a
              className="footer-social-link"
              href={link.href}
              key={link.id}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label}
            >
              <i className={getPlatformIcon(link.href)} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      <div className="footer-row footer-row--copy">
        <div className="footer-copy-main">
          <a className="footer-copy-link" href={dict.footer.copyrightHref}>
            {dict.footer.copyrightName}
          </a>
          <span className="footer-copy-sep">{dict.footer.separator}</span>
          <a
            className="footer-copy-link"
            href={dict.footer.poweredByHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            {dict.footer.poweredBy}
          </a>
        </div>
        <div className="footer-easter-egg">{dict.footer.easterEgg}</div>
      </div>

      <div className="footer-row footer-row--lang">
        <div className="footer-lang-buttons">
          {LANGUAGE_OPTIONS.map(option => (
            <button
              className={`footer-lang-btn${lang === option.lang ? ' active' : ''}`}
              type="button"
              key={option.lang}
              aria-label={option.ariaLabel}
              onClick={() => setLang(option.lang)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="footer-row footer-row--links">
        {dict.footer.quickLinks.map(link => (
          <a className="footer-link" href={link.href} key={link.href}>
            {link.label}
          </a>
        ))}
      </div>
    </div>
  )
}
