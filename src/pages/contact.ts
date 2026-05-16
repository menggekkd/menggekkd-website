/**
 * SecureContact — Anti-crawler email reveal module
 * ─────────────────────────────────────────────────────────────────────────────
 * The email address is NEVER present in HTML source or in plaintext JS strings.
 * It is stored as a Base64-encoded string and only decoded after a Turnstile
 * interaction, keeping static crawlers blind to it.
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
import { getLang } from '../data/i18n.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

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
  private static readonly ENCODED = 'bWVuZ2dla2tkQGdtYWlsLmNvbQ=='

  /** 
   * Cloudflare Turnstile Sitekey
   * Note: The current key is a testing key that always passes.
   * Replace with your production sitekey from the Cloudflare Dashboard!
   */
  private static readonly SITEKEY = '0x4AAAAAADK77fLsgHFiO7vX'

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
  static attachTo(btn: HTMLButtonElement, valueEl: HTMLElement, idleTextZh: string, idleTextEn: string): void {
    let revealed = false
    let verificationRunning = false
    let widgetContainer: HTMLDivElement | null = null

    const reveal = () => {
      if (revealed) return
      revealed = true
      const email = SecureContact.decode()
      btn.innerHTML = `<i class="fa-solid fa-envelope-open-text" aria-hidden="true"></i><span>${email}</span>`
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
      if (verificationRunning) return
      verificationRunning = true

      // Hide the button during verification
      btn.style.display = 'none'

      // Create a container for the Turnstile widget
      widgetContainer = document.createElement('div')
      widgetContainer.className = 'turnstile-widget-container'
      
      // Insert after the button
      btn.parentNode?.insertBefore(widgetContainer, btn.nextSibling)

      const renderWidget = () => {
        if (!widgetContainer) return
        const lang = getLang()
        valueEl.textContent = lang === 'zh' ? '正在验证...' : 'Verifying...'
        window.turnstile!.render(widgetContainer, {
          sitekey: SecureContact.SITEKEY,
          theme: 'dark',
          callback: () => {
            // Verification passed
            widgetContainer?.remove()
            widgetContainer = null
            btn.style.display = '' // Show button again
            verificationRunning = false
            reveal()
          },
          'error-callback': () => {
            valueEl.textContent = getLang() === 'zh'
              ? '验证失败，请稍后重试。'
              : 'Verification failed. Please try again.'
            setTimeout(() => {
              widgetContainer?.remove()
              widgetContainer = null
              btn.style.display = ''
              verificationRunning = false
              valueEl.textContent = getLang() === 'zh' ? idleTextZh : idleTextEn
            }, 3000)
          },
          'expired-callback': () => {
            widgetContainer?.remove()
            widgetContainer = null
            btn.style.display = ''
            verificationRunning = false
            valueEl.textContent = getLang() === 'zh' ? idleTextZh : idleTextEn
          }
        })
      }

      // Load script if not already present
      if (window.turnstile) {
        renderWidget()
      } else {
        valueEl.textContent = getLang() === 'zh'
          ? '正在加载 Cloudflare Turnstile...'
          : 'Loading Cloudflare Turnstile...'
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

mountHeader()
mountFooter()

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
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
  title.textContent = lang === 'zh' ? '我在这里～ (・ω・)ノ' : 'I\'m Here~ (・ω・)ノ'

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
  emailLabel.textContent = lang === 'zh' ? '邮箱' : 'Email'

  // Value placeholder — SecureContact will fill it after interaction
  const emailValue = document.createElement('p')
  emailValue.className = 'contact-method-value'
  const emailIdleTextZh = '按下 “显示邮箱” 按钮显示邮件'
  const emailIdleTextEn = 'Press "Reveal" button to show email'
  emailValue.textContent = lang === 'zh' ? emailIdleTextZh : emailIdleTextEn

  emailInfo.append(emailLabel, emailValue)

  const emailAction = document.createElement('div')
  emailAction.className = 'contact-method-action'

  // Reveal button — the only element that carries the encoded email logic
  const emailBtn = document.createElement('button') as HTMLButtonElement
  emailBtn.className = 'secure-email-btn'
  emailBtn.setAttribute('aria-label', lang === 'zh' ? '点击显示邮箱地址' : 'Click to reveal email')
  emailBtn.innerHTML = `<i class="fa-solid fa-lock" aria-hidden="true"></i>
    <span>${lang === 'zh' ? '显示邮箱' : 'Reveal'}</span>`
  emailAction.appendChild(emailBtn)

  // Wire up anti-crawler logic
  SecureContact.attachTo(emailBtn, emailValue, emailIdleTextZh, emailIdleTextEn)

  emailRow.append(emailIcon, emailInfo, emailAction)
  methods.appendChild(emailRow)

  // ── Social links ──────────────────────────────────────────────────────────────
  const socialLinks: Array<{ label: string; url: string; handle: string }> = [
    { label: lang === 'zh' ? '哔哩哔哩' : 'Bilibili',    url: 'https://space.bilibili.com/110871903', handle: '萌哥坑坑哒' },
    { label: lang === 'zh' ? 'P站' : 'Pixiv',       url: 'https://www.pixiv.net/users/81582169', handle: '萌哥坑坑哒' },
    { label: lang === 'zh' ? 'X / 推特' : 'X / Twitter', url: 'https://x.com/MengGekkd',      handle: 'MengGekkd' },
    { label: lang === 'zh' ? 'GitHub' : 'GitHub',      url: 'https://github.com/menggekkd',     handle: 'menggekkd' },
  ]

  socialLinks.forEach(({ label, url, handle }) => {
    const row = makeMethod(getPlatformIcon(url), label, handle)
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
    { label: 'QQ 群',             url: 'https://qm.qq.com/q/uVkmT0CShq', handle: '群号: 554805471' },
    { label: 'Discord 群',        url: 'https://discord.gg/CEmCSAFAVE',  handle: '加入 萌哥的Discord频道' },
    { label: '朋友的 Discord 群',  url: 'https://discord.gg/HGuy6r7ZeF',  handle: '加入 坑坑绘画咖啡厅' },
  ] : [
    { label: 'QQ Group',          url: 'https://qm.qq.com/q/uVkmT0CShq', handle: 'Group ID: 554805471' },
    { label: 'Discord',           url: 'https://discord.gg/CEmCSAFAVE',  handle: 'Join 萌哥的Discord频道' },
    { label: 'Friend\'s Discord', url: 'https://discord.gg/HGuy6r7ZeF',  handle: 'Join 坑坑绘画咖啡厅' },
  ]

  communityLinks.forEach(({ label, url, handle }) => {
    const row = makeMethod(getPlatformIcon(url), label, handle)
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
  ctaAbout.innerHTML = `<i class="icon-menggekkd-logo" aria-hidden="true"></i>
    ${lang === 'zh' ? '关于萌哥' : 'About MengGe'}`

  ctaGroup.appendChild(ctaAbout)
  shell.appendChild(ctaGroup)

  app.appendChild(shell)

  updateSEO({
    title: lang === 'zh' ? '联系萌哥' : 'Contact MengGe',
    description: lang === 'zh' ? '联系萌哥。' : 'Contact MengGe.',
    canonicalPath: '/contact.html',
    type: 'profile'
  })
}

renderPage()
registerPageRerender(renderPage)
