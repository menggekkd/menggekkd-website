/**
 * Contact page.
 */
import '../style.css'
import '../styles/pages.css'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { mountFooter } from '../site/components/Footer.ts'
import { mountHeader } from '../site/components/Header.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { mountPublicPage } from '../site/runtime/mountPublicPage.tsx'
import { SeoEffect } from '../site/runtime/seo.tsx'
import { useLang } from '../site/runtime/useLang.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

interface TurnstileOptions {
  sitekey: string
  theme: 'dark' | 'light' | 'auto'
  callback: () => void
  'error-callback': () => void
  'expired-callback': () => void
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: TurnstileOptions) => string
      reset: (widgetId: string) => void
      remove: (widgetId: string) => void
    }
    onTurnstileLoad?: () => void
  }
}

const ENCODED_EMAIL = 'bWVuZ2dla2tkQGdtYWlsLmNvbQ=='
const TURNSTILE_SITEKEY = '0x4AAAAAADK77fLsgHFiO7vX'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function decodeEmail(): string {
  return atob(ENCODED_EMAIL)
}

function ContactPage(): ReactElement {
  const lang = useLang()
  const socialLinks = useMemo(() => [
    { label: lang === 'zh' ? '哔哩哔哩' : 'Bilibili', url: 'https://space.bilibili.com/110871903', handle: '萌哥坑坑哒' },
    { label: lang === 'zh' ? 'P站' : 'Pixiv', url: 'https://www.pixiv.net/users/81582169', handle: '萌哥坑坑哒' },
    { label: lang === 'zh' ? 'X / 推特' : 'X / Twitter', url: 'https://x.com/MengGekkd', handle: 'MengGekkd' },
    { label: 'GitHub', url: 'https://github.com/menggekkd', handle: 'menggekkd' },
  ], [lang])

  const communityLinks = useMemo(() => lang === 'zh' ? [
    { label: 'QQ 群', url: 'https://qm.qq.com/q/uVkmT0CShq', handle: '群号: 554805471' },
    { label: 'Discord 群', url: 'https://discord.gg/CEmCSAFAVE', handle: '加入 萌哥的Discord频道' },
    { label: '朋友的 Discord 群', url: 'https://discord.gg/HGuy6r7ZeF', handle: '加入 坑坑绘画咖啡厅' },
  ] : [
    { label: 'QQ Group', url: 'https://qm.qq.com/q/uVkmT0CShq', handle: 'Group ID: 554805471' },
    { label: 'Discord', url: 'https://discord.gg/CEmCSAFAVE', handle: 'Join 萌哥的Discord频道' },
    { label: "Friend's Discord", url: 'https://discord.gg/HGuy6r7ZeF', handle: 'Join 坑坑绘画咖啡厅' },
  ], [lang])

  return (
    <div className="page-shell">
      <SeoEffect
        title={lang === 'zh' ? '联系萌哥' : 'Contact MengGe'}
        description={lang === 'zh' ? '联系萌哥。' : 'Contact MengGe.'}
        canonicalPath="/contact"
        type="profile"
      />
      <div className="contact-header-group">
        <p className="page-eyebrow">{lang === 'zh' ? '联系萌哥' : 'Contact MengGe'}</p>
        <h1 className="page-title">{lang === 'zh' ? '我在这里～ (・ω・)ノ' : "I'm Here~ (・ω・)ノ"}</h1>
      </div>

      <Divider />

      <div className="contact-methods">
        <SecureEmailMethod lang={lang} />
        {socialLinks.map(link => (
          <ContactMethod
            iconClass={getPlatformIcon(link.url)}
            key={link.url}
            label={link.label}
            value={link.handle}
            onClick={() => openRedirect(link.url)}
          />
        ))}
      </div>

      <div className="contact-section-group" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <h2 className="page-eyebrow">{lang === 'zh' ? '社区群组' : 'Community'}</h2>
        <div className="contact-methods">
          {communityLinks.map(link => (
            <ContactMethod
              iconClass={getPlatformIcon(link.url)}
              key={link.url}
              label={link.label}
              value={link.handle}
              onClick={() => openRedirect(link.url)}
            />
          ))}
        </div>
        <p className="contact-note" style={{ marginTop: 0 }}>
          {lang === 'zh' ? '*群组交流语言默认为中文。' : '*The primary language in these groups is Chinese.'}
        </p>
      </div>

      <Divider />

      <div className="page-cta-group">
        <a className="btn-ghost page-cta-ghost" href="/about">
          <i className="icon-menggekkd-logo" aria-hidden="true" /> {lang === 'zh' ? '关于萌哥' : 'About MengGe'}
        </a>
      </div>
    </div>
  )
}

function SecureEmailMethod({ lang }: { lang: 'en' | 'zh' }): ReactElement {
  const widgetRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<number | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'verifying' | 'error'>('idle')
  const idleTextZh = '按下 “显示邮箱” 按钮显示邮件'
  const idleTextEn = 'Press "Reveal" button to show email'

  useEffect(() => () => {
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)
  }, [])

  useEffect(() => {
    if (status !== 'loading') return

    const renderWidget = () => {
      if (!widgetRef.current || !window.turnstile) return
      setStatus('verifying')
      window.turnstile.render(widgetRef.current, {
        sitekey: TURNSTILE_SITEKEY,
        theme: 'dark',
        callback: () => {
          setEmail(decodeEmail())
          setStatus('idle')
        },
        'error-callback': () => {
          setStatus('error')
          timeoutRef.current = window.setTimeout(() => setStatus('idle'), 3000)
        },
        'expired-callback': () => setStatus('idle'),
      })
    }

    if (window.turnstile) {
      renderWidget()
      return
    }

    window.onTurnstileLoad = renderWidget
    const existingScript = document.querySelector('script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]')
    if (existingScript) return

    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad'
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  }, [status])

  function clickEmailButton(): void {
    if (email) {
      window.location.href = `mailto:${email}`
      return
    }
    if (status === 'loading' || status === 'verifying') return
    setStatus('loading')
  }

  const valueText = email
    || (status === 'loading'
      ? (lang === 'zh' ? '正在加载 Cloudflare Turnstile...' : 'Loading Cloudflare Turnstile...')
      : status === 'verifying'
        ? (lang === 'zh' ? '正在验证...' : 'Verifying...')
        : status === 'error'
          ? (lang === 'zh' ? '验证失败，请稍后重试。' : 'Verification failed. Please try again.')
          : (lang === 'zh' ? idleTextZh : idleTextEn))

  return (
    <div className="contact-method">
      <div className="contact-method-icon">
        <i className="fa-solid fa-envelope" aria-hidden="true" />
      </div>
      <div className="contact-method-info">
        <p className="contact-method-label">{lang === 'zh' ? '邮箱' : 'Email'}</p>
        <p className="contact-method-value">{valueText}</p>
      </div>
      <div className="contact-method-action">
        <button
          aria-label={email || (lang === 'zh' ? '点击显示邮箱地址' : 'Click to reveal email')}
          className={`secure-email-btn${email ? ' is-revealed' : ''}`}
          onClick={clickEmailButton}
          style={{ display: status === 'loading' || status === 'verifying' ? 'none' : undefined }}
          type="button"
        >
          <i className={email ? 'fa-solid fa-envelope-open-text' : 'fa-solid fa-lock'} aria-hidden="true" />
          <span>{email || (lang === 'zh' ? '显示邮箱' : 'Reveal')}</span>
        </button>
        {status === 'loading' || status === 'verifying' ? <div className="turnstile-widget-container" ref={widgetRef} /> : null}
      </div>
    </div>
  )
}

interface ContactMethodProps {
  iconClass: string
  label: string
  value: string
  onClick?: () => void
}

function ContactMethod({ iconClass, label, value, onClick }: ContactMethodProps): ReactElement {
  function keyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (!onClick || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    onClick()
  }

  return (
    <div
      className={`contact-method${onClick ? ' contact-method--clickable' : ''}`}
      onClick={onClick}
      onKeyDown={keyDown}
      role={onClick ? 'button' : undefined}
      style={onClick ? { cursor: 'pointer' } : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="contact-method-icon">
        <i className={iconClass} aria-hidden="true" />
      </div>
      <div className="contact-method-info">
        <p className="contact-method-label">{label}</p>
        <p className="contact-method-value">{value}</p>
      </div>
    </div>
  )
}

function Divider(): ReactElement {
  return <div className="page-divider" />
}

function openRedirect(url: string): void {
  window.open(`/redirect?target=${encodeURIComponent(url)}`, '_blank', 'noopener')
}

document.getElementById('app')?.classList.add('contact-page')
mountPublicPage(<ContactPage />)
