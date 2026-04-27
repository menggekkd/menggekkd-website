/**
 * i18n — Bilingual text dictionary
 * Single source of truth for all UI strings (Header / Footer / Home).
 * Components must not hard-code any display text — read from here only.
 */

export type Lang = 'en' | 'zh'

export interface SocialLink {
  id: string
  label: string
  icon: string   // Font Awesome class string
  href: string
}

export interface CtaLink {
  label: string
  href: string
  variant: 'primary' | 'ghost'
}

export interface I18nDict {
  header: {
    openNav: string
    support: string
    supportHref: string
  }
  footer: {
    copyright: string
    openNav: string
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
      supportHref: 'https://ko-fi.com/menggekkd', // ← replace with actual URL
    },
    footer: {
      copyright: '© 2025 萌哥坑坑哒 | Powered by Cloudflare',
      openNav:   'Menu',
      quickLinks: [
        { label: 'About',      href: '/about'      },
        { label: 'Commission', href: '/commission' },
        { label: 'Contact',    href: '/contact'    },
      ],
    },
    home: {
      title:    "Hi, I'm MenggeKKD",
      subtitle: 'Artist · 3D Modeler · Content Creator',
      cta: [
        { label: 'View My Works', href: '/artworks', variant: 'primary' },
        { label: 'About Me',      href: '/about',    variant: 'ghost'   },
      ],
    },
    social: [
      { id: 'twitter',  label: 'X / Twitter', icon: 'fa-brands fa-x-twitter', href: 'https://x.com/menggekkd'             },
      { id: 'bilibili', label: 'Bilibili',    icon: 'fa-brands fa-bilibili',  href: 'https://space.bilibili.com/'         },
      { id: 'pixiv',    label: 'Pixiv',       icon: 'fa-solid fa-paintbrush', href: 'https://www.pixiv.net/users/'        },
    ],
  },

  zh: {
    header: {
      openNav:     '打开导航',
      support:     '支持我',
      supportHref: 'https://ko-fi.com/menggekkd',
    },
    footer: {
      copyright: '© 2025 萌哥坑坑哒 | Powered by Cloudflare',
      openNav:   '菜单',
      quickLinks: [
        { label: '关于我', href: '/about'      },
        { label: '约稿',   href: '/commission' },
        { label: '联系',   href: '/contact'    },
      ],
    },
    home: {
      title:    '你好，我是萌哥坑坑哒',
      subtitle: '画师 · 3D 建模师 · 内容创作者',
      cta: [
        { label: '查看作品', href: '/artworks', variant: 'primary' },
        { label: '关于我',   href: '/about',    variant: 'ghost'   },
      ],
    },
    social: [
      { id: 'twitter',  label: 'X / 推特', icon: 'fa-brands fa-x-twitter', href: 'https://x.com/menggekkd'      },
      { id: 'bilibili', label: 'B站',      icon: 'fa-brands fa-bilibili',  href: 'https://space.bilibili.com/' },
      { id: 'pixiv',    label: 'P站',      icon: 'fa-solid fa-paintbrush', href: 'https://www.pixiv.net/users/'},
    ],
  },
}

// ── Active language (will be wired to i18n state manager in a later task) ──
export let currentLang: Lang = 'en'

export function setLang(lang: Lang): void {
  currentLang = lang
}
