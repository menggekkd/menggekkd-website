/**
 * i18n — Bilingual text dictionary
 * Single source of truth for all UI strings (Header / Footer / Home).
 * Components must not hard-code any display text — read from here only.
 */

export type Lang = 'en' | 'zh'

export type LocalizedString = string | Record<Lang, string>

export function getLocalized(text: LocalizedString, lang: Lang = getLang()): string {
  if (typeof text === 'string') return text
  return text[lang] || text['en'] || ''
}


export interface SocialLink {
  id: string
  label: string
  href: string
}

export interface CtaLink {
  label: string
  href: string
  variant: 'primary' | 'ghost'
  iconClass?: string
}

export interface I18nDict {
  header: {
    openNav: string
    support: string
    supportHref: string
  }
  footer: {
    copyrightName:    string
    copyrightHref:    string
    separator:        string
    poweredBy:        string
    poweredByHref:    string
    openNav:          string
    langLabel:        string
    easterEgg:        string
    quickLinks: { label: string; href: string }[]
  }
  home: {
    title: string
    subtitle: string
    cta: CtaLink[]
  }
  social: SocialLink[]
}

export const i18n: Record<Lang, I18nDict> = {
  en: {
    header: {
      openNav:     'Open Navigation',
      support:     'Support Me',
      supportHref: 'https://patreon.com/MengGe_KKD', // ← replace with actual URL
    },
    footer: {
      copyrightName:  '© 2026 MengGe_KKD',
      copyrightHref:  '/',
      separator:      '|',
      poweredBy:      'Powered by Cloudflare',
      poweredByHref:  'https://www.cloudflare.com',
      openNav:        'Menu',
      langLabel:      'Language',
      easterEgg:      'ヾ(•ω•`) Hey~',
      quickLinks: [
        { label: 'Home',    href: '/' },
        { label: 'Privacy Policy', href: '/privacy-policy' },
        { label: 'Docs', href: '/docs' },
//      { label: '[REDACTED]', href: '/empty' },
      ],
    },
    home: {
      title:    "MengGe's website",
      subtitle: 'This is MengGe\'s site, Welcome!',
      cta: [
        { label: 'View MengGe\'s Works', href: '/portfolio', variant: 'primary', iconClass: 'fa-solid fa-photo-film' },
        { label: 'About MengGe', href: '/about',    variant: 'ghost',   iconClass: 'icon-menggekkd-logo'   },
      ],
    },
    social: [
      { id: 'twitter',  label: 'X / Twitter', href: 'https://x.com/MengGekkd' },
      { id: 'youtube', label: 'YouTube',    href: 'https://youtube.com/@MengGe_KKD' },
      { id: 'pixiv',    label: 'Pixiv',       href: 'https://www.pixiv.net/users/70363431' },
    ],
  },

  zh: {
    header: {
      openNav:     '打开导航',
      support:     '给萌哥充电',
      supportHref: 'https://b23.tv/mCPYGcD',
    },
    footer: {
      copyrightName:  '© 2026 萌哥坑坑哒',
      copyrightHref:  '/',
      separator:      '|',
      poweredBy:      '部署至 Cloudflare',
      poweredByHref:  'https://www.cloudflare.com/zh-cn/',
      openNav:        '菜单',
      langLabel:      '语言',
      easterEgg:      'ヾ(•ω•`) 呐~',
      quickLinks: [
        { label: '主页',    href: '/' },
        { label: '隐私政策', href: '/privacy-policy' },
        { label: '文档', href: '/docs' },
//      { label: '[数据删除]', href: '/empty' },
      ],
    },
    home: {
      title:    '萌哥坑坑哒的网站',
      subtitle: '这里是萌哥的网站，欢迎你来！',
      cta: [
        { label: '看看萌哥的作品', href: '/portfolio', variant: 'primary', iconClass: 'fa-solid fa-photo-film' },
        { label: '关于萌哥',   href: '/about',    variant: 'ghost',   iconClass: 'icon-menggekkd-logo'   },
      ],
    },
    social: [
      { id: 'twitter',  label: 'X / 推特', href: 'https://x.com/MengGekkd'      },
      { id: 'bilibili', label: '哔哩哔哩', href: 'https://space.bilibili.com/110871903' },
      { id: 'pixiv',    label: 'Pixiv',    href: 'https://www.pixiv.net/users/70363431'},
    ],
  },
}

// ── Active language state ───────────────────────────────────────────────────
const LANG_STORAGE_KEY = 'site-language'

function getLanguageStorage(): Storage | null {
  if (
    typeof globalThis.localStorage === 'undefined'
    || typeof globalThis.localStorage.getItem !== 'function'
    || typeof globalThis.localStorage.setItem !== 'function'
  ) {
    return null
  }

  return globalThis.localStorage
}

// Initialize language from localStorage or browser preference
function initializeLanguage(): Lang {
  // Check localStorage first
  const storage = getLanguageStorage()
  const stored = storage?.getItem(LANG_STORAGE_KEY) as Lang | null
  if (stored && (stored === 'en' || stored === 'zh')) {
    return stored
  }

  // Check browser language preference
  const browserLang = typeof globalThis.navigator?.language === 'string'
    ? globalThis.navigator.language.toLowerCase()
    : ''
  if (browserLang.startsWith('zh')) {
    return 'zh'
  }

  return 'en'
}

export let currentLang: Lang = initializeLanguage()

export function setLang(lang: Lang): void {
  if (lang === currentLang) return
  currentLang = lang
  getLanguageStorage()?.setItem(LANG_STORAGE_KEY, lang)
  
  // Dispatch custom event for components to listen
  if (typeof globalThis.window !== 'undefined' && typeof globalThis.window.dispatchEvent === 'function') {
    globalThis.window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang } }))
  }
}

export function getLang(): Lang {
  return currentLang
}
