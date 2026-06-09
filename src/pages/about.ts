/**
 * About page – renders dynamically based on current language.
 * Refactored to use reusable component factories.
 */
import '../style.css'
import '../styles/pages.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { createButton, createSocialButton } from '../components/Button.ts'
import { createDivider } from '../components/Divider.ts'
import { createTagGroup } from '../components/TagGroup.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { getLang, getLocalized } from '../data/i18n.ts'
import { skillTags, software2D, software3D, softwareOther, heroSocialLinks, publishingPlatforms } from '../data/skills.ts'
import platformsBg from '../assets/ui/background/BG_WarmthFromMiku.webp'
import { artworks } from '../data/artworks.ts'
import { getMergedArtworks, initPublicContent } from '../shared/content/publicContent.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

async function renderPage(): Promise<void> {
  // Sync with admin Artwork Gallery data (merged: built-in + admin overrides)
  await initPublicContent()
  const mergedArtworks = getMergedArtworks(artworks)

  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = '' // clear previous content
  app.className = 'about-page'

  // ── Outer shell (container-max) ───────────────────────────────────────────────
  const shell = document.createElement('div')
  shell.className = 'about-shell'

  // ════════════════════════════════════════════════════════════════════════════
  // INTRO BLOCK (constrained to prose width: 760px)
  // ════════════════════════════════════════════════════════════════════════════
  const intro = document.createElement('div')
  intro.className = 'about-intro'

  // ── Hero: avatar (left) + title (right) ──────────────────────────────────────
  const hero = document.createElement('div')
  hero.className = 'about-hero'

  // Avatar slot
  const avatarWrap = document.createElement('div')
  avatarWrap.className = 'about-avatar-wrap'
  const avatarImg = document.createElement('img')
  avatarImg.className = 'about-avatar'
  avatarImg.src = new URL('../assets/icons/profile/PFP_MengGeKKD.webp', import.meta.url).href
  avatarImg.alt = 'MengGeKKD avatar'
  avatarImg.loading = 'lazy'
  const avatarFallback = document.createElement('div')
  avatarFallback.className = 'about-avatar-fallback'
  avatarFallback.innerHTML = '<i class="fa-solid fa-user" aria-hidden="true"></i>'
  avatarImg.addEventListener('error', () => {
    avatarImg.style.display = 'none'
    avatarFallback.style.display = 'flex'
  })
  avatarWrap.append(avatarImg, avatarFallback)

  // Title text block
  const heroText = document.createElement('div')
  heroText.className = 'about-hero-text'
  const eyebrow = document.createElement('p')
  eyebrow.className = 'page-eyebrow'
  eyebrow.textContent = lang === 'zh' ? '关于萌哥' : 'About MengGe'
  const titleEl = document.createElement('h1')
  titleEl.className = 'page-title'
  titleEl.innerHTML = lang === 'zh'
    ? '嗨，我是 萌哥坑坑哒！<span style="white-space: nowrap">(・ω・)ノ</span>'
    : "Hi, I'm MengGe_KKD! <span style=\"white-space: nowrap\">(・ω・)ノ</span>"
  heroText.append(eyebrow, titleEl)
  hero.append(avatarWrap, heroText)
  intro.appendChild(hero)

  // Divider
  intro.appendChild(createDivider())

  // Bio paragraphs
  const bio = document.createElement('div')
  bio.className = 'about-bio'
  const paragraphs = lang === 'zh'
    ? [
        `萌哥只是个普通的画师、3D建模人。`,
        `你可以叫我萌哥。`,
        `对游戏有着浓厚的兴趣，爱好画画和3D建模，无畏折腾。`,
        `除了画画，我也会学习一些新事物，例如游戏引擎和一些小工具。（比如这个网站）`
      ]
    : [
        `MengGe_KKD (萌哥坑坑哒) is a 2D and 3D Artist from China.`,
        `You can call me MengGe.`,
        `I have a strong interest in games and enjoy drawing, 3D modeling, and trying new things.`,
        `Besides drawing, I also enjoy learning new things, such as game engines and small tools. (Like this website)`
      ]
  paragraphs.forEach(html => {
    const p = document.createElement('p')
    p.innerHTML = html
    bio.appendChild(p)
  })
  intro.appendChild(bio)

  // ════════════════════════════════════════════════════════════════════════════
  // Tag groups — using createTagGroup component
  // ════════════════════════════════════════════════════════════════════════════
  const resolveHref = (href: import('../data/i18n.ts').LocalizedString) => getLocalized(href, lang)

  intro.appendChild(createTagGroup({
    label: lang === 'zh' ? '技能' : 'SKILLS',
    modifier: 'skill',
    tags: skillTags[lang],
    resolveHref,
  }))

  // Software tags — image URLs are already resolved by Vite in skills.ts
  intro.appendChild(createTagGroup({
    label: lang === 'zh' ? '2D 软件' : '2D SOFTWARE',
    modifier: 'software',
    tags: software2D,
    resolveHref,
  }))
  intro.appendChild(createTagGroup({
    label: lang === 'zh' ? '3D 软件' : '3D SOFTWARE',
    modifier: 'software',
    tags: software3D,
    resolveHref,
  }))
  intro.appendChild(createTagGroup({
    label: lang === 'zh' ? '其他工具' : 'OTHER TOOLS',
    modifier: 'software',
    tags: softwareOther,
    resolveHref,
  }))

  // Social media icons row — using createSocialButton
  const socialRow = document.createElement('div')
  socialRow.className = 'about-social-icons'
  heroSocialLinks.forEach(({ label, href }) => {
    socialRow.appendChild(createSocialButton(href, getPlatformIcon(href), label))
  })
  intro.appendChild(socialRow)

  // CTA buttons — using createButton
  const ctaGroup = document.createElement('div')
  ctaGroup.className = 'page-cta-group'
  ctaGroup.appendChild(createButton({
    variant: 'primary',
    label: lang === 'zh' ? '看看我的作品' : 'View My Works',
    iconClass: 'fa-solid fa-photo-film',
    href: '/portfolio.html',
    className: 'page-cta-primary',
  }))
  ctaGroup.appendChild(createButton({
    variant: 'ghost',
    label: lang === 'zh' ? '和我聊天' : 'Contact Me',
    iconClass: 'fa-solid fa-envelope',
    href: '/contact.html',
    className: 'page-cta-ghost',
  }))
  intro.appendChild(ctaGroup)

  shell.appendChild(intro)

  // Featured works section
  shell.appendChild(createDivider('about-wide-divider'))
  const featured = mergedArtworks.filter(a => a.featured).length ? mergedArtworks.filter(a => a.featured) : mergedArtworks.slice(0, 6)
  mountMasonryGallery(shell, featured, { title: lang === 'zh' ? '精选作品' : 'Featured Works' })

  // ════════════════════════════════════════════════════════════════════════════
  // Platform links section — using createCoverBackground + createButton
  // ════════════════════════════════════════════════════════════════════════════
  const cardInner = document.createElement('div')
  cardInner.className = 'about-platforms-inner'

  const platformTitle = document.createElement('h2')
  platformTitle.className = 'about-platforms-title'
  platformTitle.textContent = lang === 'zh' ? '我在哪里发布作品？' : 'Where do I post my work?'

  const platformDesc = document.createElement('p')
  platformDesc.className = 'about-platforms-desc'
  platformDesc.textContent = lang === 'zh'
    ? '我的作品发布在多个平台。欢迎你的关注。(^ ^)'
    : "My work is spread across multiple platforms. Welcome to follow me. (^ ^)"

  const platformLinks = document.createElement('div')
  platformLinks.className = 'about-platform-links'

  publishingPlatforms[lang].forEach(({ label, href }) => {
    platformLinks.appendChild(createButton({
      variant: 'icon-label',
      label,
      iconClass: getPlatformIcon(href),
      href,
      external: true,
      className: 'about-platform-link-btn',
    }))
  })

  cardInner.append(platformTitle, platformDesc, platformLinks)

  // Platform links section — keep original structure (CSS uses ::before overlay)
  const platformsSection = document.createElement('section')
  platformsSection.className = 'about-platforms-section'
  platformsSection.style.backgroundImage = `url(${platformsBg})`
  platformsSection.appendChild(cardInner)

  app.appendChild(shell)
  app.appendChild(platformsSection)

  updateSEO({
    title: lang === 'zh' ? '关于萌哥' : 'About MengGe',
    description: lang === 'zh' ? '关于萌哥 —— 只是个插画师、3D 建模师与视频作者。' : 'About MengGe — Illustrator, 3D Modeler & Video Creator.',
    canonicalPath: '/about.html',
    type: 'profile'
  })
}

async function init() {
  await initPublicContent()
  renderPage()
  registerPageRerender(renderPage)
  // Re-render when admin data changes (e.g., artwork edits from admin panel)
  window.addEventListener('admin-data-changed', () => renderPage())
}
init()
