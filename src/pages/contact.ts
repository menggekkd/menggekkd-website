/**
 * SecureContact — Anti-crawler email reveal module
 * ─────────────────────────────────────────────────────────────────────────────
 * The email address is NEVER present in HTML source or in plaintext JS strings.
 * It is stored as a Base64-encoded string and only decoded upon real user
 * interaction (mouseenter or click), keeping static crawlers blind to it.
 *
 * To update the email:
 *   1. Run in browser console: btoa('your@email.com')
 *   2. Replace the ENCODED constant below with the result.
 */

// Contact page entry point
import '../style.css'
import '../styles/pages.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { currentLang } from '../data/i18n.ts'

// ══════════════════════════════════════════════════════════════════════════════
// SecureContact — email anti-scraping utility
// ══════════════════════════════════════════════════════════════════════════════

class SecureContact {
  /**
   * Base64-encoded email address.
   * Plain value: contact@menggekkd.com  (replace with btoa('your@email.com'))
   * Generated via: btoa('contact@menggekkd.com')
   */
  private static readonly ENCODED = 'Y29udGFjdEBtZW5nZ2Vra2QuY29t'

  /** Decode the email exactly once. */
  private static decode(): string {
    return atob(SecureContact.ENCODED)
  }

  /**
   * Attach reveal behaviour to a button element.
   *
   * First interaction (mouseenter): shows the decoded address as button text.
   * Click after reveal: opens the default mail client via mailto:.
   * Click before reveal: decodes + opens mailto: immediately (touch devices).
   *
   * @param btn    The <button> element acting as the trigger.
   * @param valueEl Optional element to mirror the email text into (e.g. adjacent span).
   */
  static attachTo(btn: HTMLButtonElement, valueEl?: HTMLElement): void {
    let revealed = false

    const reveal = () => {
      if (revealed) return
      revealed = true
      const email = SecureContact.decode()
      btn.textContent = email
      btn.classList.add('is-revealed')
      btn.setAttribute('aria-label', email)
      if (valueEl) valueEl.textContent = email
    }

    const openMail = () => {
      const email = SecureContact.decode()
      window.location.href = `mailto:${email}`
    }

    // mouseenter: reveal address (desktop hover)
    btn.addEventListener('mouseenter', reveal, { once: true })

    // click: reveal (if not yet) then open mail client
    btn.addEventListener('click', () => {
      if (!revealed) reveal()
      openMail()
    })
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Page assembly
// ══════════════════════════════════════════════════════════════════════════════

const lang = currentLang

mountHeader()
mountFooter()

const app = document.getElementById('app')!
app.className = 'contact-page'

const shell = document.createElement('div')
shell.className = 'page-shell'

// ── Eyebrow + title ───────────────────────────────────────────────────────────
const eyebrow = document.createElement('p')
eyebrow.className = 'page-eyebrow'
eyebrow.textContent = lang === 'zh' ? '联系我' : 'Contact'

const title = document.createElement('h1')
title.className = 'page-title'
title.textContent = lang === 'zh' ? '我在这里 ✉️' : 'Get in Touch ✉️'

shell.append(eyebrow, title)

// ── Divider ───────────────────────────────────────────────────────────────────
const div1 = document.createElement('div')
div1.className = 'page-divider'
shell.appendChild(div1)

// ── Contact methods ───────────────────────────────────────────────────────────
const methods = document.createElement('div')
methods.className = 'contact-methods'

// Helper: build a generic contact row
function makeMethod(iconClass: string, label: string, valueText: string): HTMLElement {
  const row = document.createElement('div')
  row.className = 'contact-method'

  const icon = document.createElement('div')
  icon.className = 'contact-method-icon'
  icon.innerHTML = `<i class="${iconClass}" aria-hidden="true"></i>`

  const info = document.createElement('div')
  info.className = 'contact-method-info'

  const lbl = document.createElement('p')
  lbl.className = 'contact-method-label'
  lbl.textContent = label

  const val = document.createElement('p')
  val.className = 'contact-method-value'
  val.textContent = valueText

  info.append(lbl, val)
  row.append(icon, info)
  return row
}

// ── Email row (anti-crawler) ──────────────────────────────────────────────────
const emailRow = document.createElement('div')
emailRow.className = 'contact-method'

const emailIcon = document.createElement('div')
emailIcon.className = 'contact-method-icon'
emailIcon.innerHTML = '<i class="fa-solid fa-envelope" aria-hidden="true"></i>'

const emailInfo = document.createElement('div')
emailInfo.className = 'contact-method-info'

const emailLabel = document.createElement('p')
emailLabel.className = 'contact-method-label'
emailLabel.textContent = lang === 'zh' ? '电子邮件' : 'Email'

// Value placeholder — SecureContact will fill it after interaction
const emailValue = document.createElement('p')
emailValue.className = 'contact-method-value'
emailValue.textContent = lang === 'zh' ? '悬停或点击以显示' : 'Hover or click to reveal'

emailInfo.append(emailLabel, emailValue)

// Reveal button — the only element that carries the encoded email logic
const emailBtn = document.createElement('button') as HTMLButtonElement
emailBtn.className = 'secure-email-btn'
emailBtn.setAttribute('aria-label', lang === 'zh' ? '点击显示邮件地址' : 'Click to reveal email')
emailBtn.innerHTML = `<i class="fa-solid fa-lock" aria-hidden="true"></i>
  <span>${lang === 'zh' ? '显示邮件' : 'Reveal'}</span>`

// Wire up anti-crawler logic
SecureContact.attachTo(emailBtn, emailValue)

emailRow.append(emailIcon, emailInfo, emailBtn)
methods.appendChild(emailRow)

// ── Social links ──────────────────────────────────────────────────────────────
const socialLinks: Array<{ icon: string; label: string; url: string; handle: string }> = [
  { icon: 'fa-brands fa-x-twitter', label: 'X / Twitter', url: 'https://x.com/menggekkd',      handle: '@menggekkd' },
  { icon: 'fa-brands fa-bilibili',  label: 'Bilibili',    url: 'https://space.bilibili.com/0', handle: '@menggekkd' },
]

socialLinks.forEach(({ icon, label, url, handle }) => {
  const row = makeMethod(icon, label, handle)
  // Make the whole row a link
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.style.cssText = 'display:contents; text-decoration:none; color:inherit;'
  row.addEventListener('click', () => window.open(url, '_blank', 'noopener'))
  row.style.cursor = 'pointer'
  methods.appendChild(row)
})

shell.appendChild(methods)

// ── Note ──────────────────────────────────────────────────────────────────────
const note = document.createElement('p')
note.className = 'contact-note'
note.textContent = lang === 'zh'
  ? '一般会在几个工作日内回复邮件。也欢迎通过社交平台私信联系我。'
  : 'I typically reply within a few business days. Feel free to reach out via social platforms too.'
shell.appendChild(note)

// ── Back to about ─────────────────────────────────────────────────────────────
const ctaGroup = document.createElement('div')
ctaGroup.className = 'page-cta-group'

const ctaAbout = document.createElement('a')
ctaAbout.className = 'page-cta-ghost'
ctaAbout.href = '/about.html'
ctaAbout.innerHTML = `<i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
  ${lang === 'zh' ? '关于我' : 'About Me'}`

ctaGroup.appendChild(ctaAbout)
shell.appendChild(ctaGroup)

app.appendChild(shell)
