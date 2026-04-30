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

declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: any) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
    onTurnstileLoad?: () => void;
  }
}

// Contact page entry point
import '../style.css'
import '../styles/pages.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { currentLang } from '../data/i18n.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()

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

  /** 
   * Cloudflare Turnstile Sitekey
   * Note: The current key is a testing key that always passes.
   * Replace with your production sitekey from the Cloudflare Dashboard!
   */
  private static readonly SITEKEY = '1x00000000000000000000AA'

  /** Decode the email exactly once. */
  private static decode(): string {
    return atob(SecureContact.ENCODED)
  }

  /**
   * Attach reveal behaviour to a button element.
   *
   * @param btn    The <button> element acting as the trigger.
   * @param valueEl Optional element to mirror the email text into (e.g. adjacent span).
   */
  static attachTo(btn: HTMLButtonElement, valueEl: HTMLElement): void {
    let revealed = false

    const reveal = () => {
      if (revealed) return
      revealed = true
      const email = SecureContact.decode()
      btn.textContent = email
      btn.classList.add('is-revealed')
      btn.setAttribute('aria-label', email)
      valueEl.textContent = email
    }

    const openMail = () => {
      const email = SecureContact.decode()
      window.location.href = `mailto:${email}`
    }

    // click: trigger Turnstile challenge, then reveal
    btn.addEventListener('click', () => {
      if (revealed) {
        openMail()
        return
      }

      // Hide the button during verification
      btn.style.display = 'none'

      // Create a container for the Turnstile widget
      const widgetContainer = document.createElement('div')
      widgetContainer.className = 'turnstile-widget-container'
      widgetContainer.style.marginTop = '10px'
      
      // Insert after the button
      btn.parentNode?.insertBefore(widgetContainer, btn.nextSibling)

      const renderWidget = () => {
        valueEl.textContent = 'Verifying...'
        window.turnstile!.render(widgetContainer, {
          sitekey: SecureContact.SITEKEY,
          callback: () => {
            // Verification passed
            widgetContainer.remove()
            btn.style.display = '' // Show button again
            reveal()
          },
          'error-callback': () => {
            valueEl.textContent = 'Verification failed. Please refresh and try again.'
            setTimeout(() => {
              widgetContainer.remove()
              btn.style.display = ''
              valueEl.textContent = 'Hover or click to reveal'
            }, 3000)
          }
        })
      }

      // Load script if not already present
      if (window.turnstile) {
        renderWidget()
      } else {
        valueEl.textContent = 'Loading secure challenge...'
        window.onTurnstileLoad = renderWidget
        const script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad'
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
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

const headerGroup = document.createElement('div')
headerGroup.className = 'contact-header-group'

// ── Eyebrow + title ───────────────────────────────────────────────────────────
const eyebrow = document.createElement('p')
eyebrow.className = 'page-eyebrow'
eyebrow.textContent = lang === 'zh' ? '联系萌哥' : 'Contact MengGe'

const title = document.createElement('h1')
title.className = 'page-title'
title.textContent = lang === 'zh' ? '我在这里～ (・ω・)ノ"' : "I'm Here~ (・ω・)ノ"

headerGroup.append(eyebrow, title)
shell.appendChild(headerGroup)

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
emailValue.textContent = lang === 'zh' ? '按下Reveal按钮显示邮件' : 'Press Reveal button to show email'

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
  { icon: 'fa-brands fa-bilibili',  label: 'Bilibili',    url: 'https://space.bilibili.com/110871903', handle: '萌哥坑坑哒' },
  { icon: 'fa-brands fa-pixiv',     label: 'Pixiv',       url: 'https://www.pixiv.net/users/81582169', handle: '萌哥坑坑哒' },
  { icon: 'fa-brands fa-x-twitter', label: 'X / Twitter', url: 'https://x.com/MengGekkd',      handle: 'MengGekkd' },
  { icon: 'fa-brands fa-github',    label: 'GitHub',      url: 'https://github.com/menggekkd',     handle: 'menggekkd' },
]

socialLinks.forEach(({ icon, label, url, handle }) => {
  const row = makeMethod(icon, label, handle)
  // Make the whole row a link
  row.addEventListener('click', () => {
    window.open(`/redirect.html?target=${encodeURIComponent(url)}`, '_blank', 'noopener')
  })
  row.style.cursor = 'pointer'
  methods.appendChild(row)
})

shell.appendChild(methods)

// ── Community links ───────────────────────────────────────────────────────────
const communitySection = document.createElement('div')
communitySection.className = 'contact-section-group'
communitySection.style.display = 'flex'
communitySection.style.flexDirection = 'column'
communitySection.style.gap = 'var(--space-4)'

const communityTitle = document.createElement('h2')
communityTitle.className = 'page-eyebrow'
communityTitle.textContent = lang === 'zh' ? '社区群组' : 'Community'
communitySection.appendChild(communityTitle)

const communityMethods = document.createElement('div')
communityMethods.className = 'contact-methods'

const communityLinks = lang === 'zh' ? [
  { icon: 'fa-brands fa-qq',      label: 'QQ 群',       url: 'https://qm.qq.com/q/uVkmT0CShq', handle: '群号: 554805471' },
  { icon: 'fa-brands fa-discord', label: 'Discord',     url: 'https://discord.com/invite/CEmCSAFAVE', handle: '加入萌哥的Discord频道' },
] : [
  { icon: 'fa-brands fa-qq',      label: 'QQ Group',    url: 'https://qm.qq.com/q/uVkmT0CShq', handle: 'Group ID: 554805471' },
  { icon: 'fa-brands fa-discord', label: 'Discord',     url: 'https://discord.com/invite/CEmCSAFAVE', handle: 'Join 萌哥的Discord频道' },
]

communityLinks.forEach(({ icon, label, url, handle }) => {
  const row = makeMethod(icon, label, handle)
  if (url !== '#') {
    row.addEventListener('click', () => {
      window.open(`/redirect.html?target=${encodeURIComponent(url)}`, '_blank', 'noopener')
    })
    row.style.cursor = 'pointer'
  }
  communityMethods.appendChild(row)
})

communitySection.appendChild(communityMethods)

const communityNote = document.createElement('p')
communityNote.className = 'contact-note'
communityNote.style.marginTop = '0'
communityNote.textContent = lang === 'zh' 
  ? '*群组交流语言默认为中文。' 
  : '*The primary language in these groups is Chinese.'
communitySection.appendChild(communityNote)

shell.appendChild(communitySection)

const div2 = document.createElement('div')
div2.className = 'page-divider'
shell.appendChild(div2)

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
