/**
 * About page – renders dynamically based on current language.
 */
import '../style.css'
import '../styles/pages.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { getLang, getLocalized } from '../data/i18n.ts'
import type { LocalizedString } from '../data/i18n.ts'
import platformsBg from '../assets/ui/background/BG_WarmthFromMiku.webp'
import { artworks } from '../data/artworks.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

function renderPage(): void {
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
  const div1 = document.createElement('div')
  div1.className = 'page-divider'
  intro.appendChild(div1)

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

  // Helper for tag groups
  function makeTagGroup(groupLabel: string, tags: Array<{ icon?: string; image?: string; label: string; href?: LocalizedString }>, modifier: string = 'skill') {
    const group = document.createElement('div')
    group.className = `about-tag-group about-tag-group--${modifier}`
    const glbl = document.createElement('p')
    glbl.className = 'about-tag-group-label'
    glbl.textContent = groupLabel
    const row = document.createElement('div')
    row.className = 'about-tags'
    tags.forEach(tagItem => {
      const resolvedHref = tagItem.href ? getLocalized(tagItem.href, lang) : ''
      const tag = resolvedHref
        ? document.createElement('a')
        : document.createElement('span')
      tag.className = `about-tag about-tag--${modifier}`
      if (resolvedHref) {
        ;(tag as HTMLAnchorElement).href = resolvedHref
        ;(tag as HTMLAnchorElement).target = '_blank'
        ;(tag as HTMLAnchorElement).rel = 'noopener noreferrer'
        tag.classList.add('about-tag--link')
      }
      let mediaHtml = ''
      if (tagItem.image) {
        mediaHtml = `<img src="${tagItem.image}" alt="" class="about-tag-img" aria-hidden="true" loading="lazy" />`
      } else if (tagItem.icon) {
        mediaHtml = `<i class="${tagItem.icon}" aria-hidden="true"></i>`
      }
      tag.innerHTML = `${mediaHtml}<span class="about-tag-text">${tagItem.label}</span>`
      row.appendChild(tag)
    })
    group.append(glbl, row)
    return group
  }

  // Skill tags
  const skillTags = lang === 'zh'
    ? [
        { icon: 'fa-solid fa-paintbrush', label: '插画' , href: '/works/illustrations' },
        { icon: 'fa-solid fa-cube', label: '3D 建模' , href: '/works/3d' },
        { icon: 'fa-solid fa-bezier-curve', label: '数字绘画' },
        { icon: 'fa-solid fa-palette', label: '绘画' , href: '/works/illustrations' },
        { icon: 'fa-solid fa-film', label: '动画' , href: '/works/videos' },
        { icon: 'fa-solid fa-gamepad', label: '游戏' , href: 'https://steamcommunity.com/id/MengGe_KKD/' }
      ]
    : [
        { icon: 'fa-solid fa-paintbrush', label: 'Illustration' , href: '/works/illustrations' },
        { icon: 'fa-solid fa-cube', label: '3D Modeling' , href: '/works/3d' },
        { icon: 'fa-solid fa-bezier-curve', label: 'Digital Painting' },
        { icon: 'fa-solid fa-palette', label: 'Drawing' , href: '/works/illustrations' },
        { icon: 'fa-solid fa-film', label: 'Animation' , href: '/works/videos' },
        { icon: 'fa-solid fa-gamepad', label: 'Gaming' , href: 'https://steamcommunity.com/id/MengGe_KKD/' }
      ]
  intro.appendChild(makeTagGroup(lang === 'zh' ? '技能' : 'SKILLS', skillTags, 'skill'))

  // Software tags (2D, 3D, other)
  const software2D = [
    { image: new URL('../assets/icons/software/Icon-software_ClipStudioPaint.webp', import.meta.url).href, label: 'Clip Studio Paint' , href: { en: 'https://www.clipstudio.net/en/', zh: 'https://www.clipstudio.net/sc/' }  },
    { image: new URL('../assets/icons/software/Icon-software_Procreate.webp', import.meta.url).href, label: 'Procreate' , href: { en: 'https://procreate.com/', zh: 'https://procreate.com/cn' } },
    { image: new URL('../assets/icons/software/Icon-software_Affinity.webp', import.meta.url).href, label: 'Affinity' , href: { en: 'https://www.affinity.studio/', zh: 'https://www.canva.cn/affinity' } },
    { image: new URL('../assets/icons/software/Icon-software_Photoshop.webp', import.meta.url).href, label: 'Photoshop' , href: 'https://www.adobe.com/products/photoshop.html' },
    { image: new URL('../assets/icons/software/Icon-software_Illustrator.webp', import.meta.url).href, label: 'Illustrator' , href: 'https://www.adobe.com/products/illustrator.html' },
    { image: new URL('../assets/icons/software/Icon-software_Figma.webp', import.meta.url).href, label: 'Figma' , href: 'https://www.figma.com/'  }
  ]
  const software3D = [
    { image: new URL('../assets/icons/software/Icon-software_Blender.webp', import.meta.url).href, label: 'Blender' , href: 'https://www.blender.org/' },
    { image: new URL('../assets/icons/software/Icon-software_ZBrush.webp', import.meta.url).href, label: 'ZBrush' , href: { en: 'https://www.maxon.net/en/zbrush', zh: 'https://www.maxon.net/zh/zbrush' } },
    { image: new URL('../assets/icons/software/Icon-software_Substance3DPainter.webp', import.meta.url).href, label: 'Substance Painter' , href: 'https://www.adobe.com/products/substance3d/apps/painter.html' },
    { image: new URL('../assets/icons/software/Icon-software_UnrealEngine.webp', import.meta.url).href, label: 'Unreal Engine' , href: { en: 'https://www.unrealengine.com/?lang=en', zh: 'https://www.unrealengine.com/?lang=zh-CN' } },
    { image: new URL('../assets/icons/software/Icon-software_UnityEngine.webp', import.meta.url).href, label: 'Unity' , href: { en: 'https://unity.com/', zh: 'https://unity.com/cn' } },
    { image: new URL('../assets/icons/software/Icon-software_3dsMax.webp', import.meta.url).href, label: '3ds Max' , href: { en: 'https://www.autodesk.com/products/3ds-max/overview', zh: 'https://www.autodesk.com.cn/products/3ds-max/overview' } }
  ]
  const softwareOther = [
    { image: new URL('../assets/icons/software/Icon-software_DaVinciResolve.webp', import.meta.url).href, label: 'DaVinci Resolve' , href: { en: 'https://www.blackmagicdesign.com/products/davinciresolve', zh: 'https://www.blackmagicdesign.com/cn/products/davinciresolve' } },
    { image: new URL('../assets/icons/software/Icon-software_AfterEffects.webp', import.meta.url).href, label: 'After Effects' , href: 'https://www.adobe.com/products/aftereffects.html' }
  ]
  intro.appendChild(makeTagGroup(lang === 'zh' ? '2D 软件' : '2D SOFTWARE', software2D, 'software'))
  intro.appendChild(makeTagGroup(lang === 'zh' ? '3D 软件' : '3D SOFTWARE', software3D, 'software'))
  intro.appendChild(makeTagGroup(lang === 'zh' ? '其他工具' : 'OTHER TOOLS', softwareOther, 'software'))

  // Social media icons (hero section)
  const heroSocialLinks = [
    { label: 'Bilibili', href: 'https://space.bilibili.com/110871903' },
    { label: 'Pixiv', href: 'https://www.pixiv.net/users/70363431' },
    { label: 'Artstation', href: 'https://www.artstation.com/mengge_kkd' },
    { label: 'Youtube', href: 'https://youtube.com/@menggekkd' },
    { label: 'X / Twitter', href: 'https://x.com/MengGekkd' },
    { label: 'GitHub', href: 'https://github.com/menggekkd' }
  ]
  const socialRow = document.createElement('div')
  socialRow.className = 'about-social-icons'
  heroSocialLinks.forEach(({ label, href }) => {
    const btn = document.createElement('a')
    btn.className = 'about-social-icon-btn'
    btn.href = href
    btn.target = '_blank'
    btn.rel = 'noopener noreferrer'
    btn.setAttribute('aria-label', label)
    btn.innerHTML = `<i class="${getPlatformIcon(href)}" aria-hidden="true"></i>`
    socialRow.appendChild(btn)
  })
  intro.appendChild(socialRow)

  // CTA buttons
  const ctaGroup = document.createElement('div')
  ctaGroup.className = 'page-cta-group'
  const ctaPortfolio = document.createElement('a')
  ctaPortfolio.className = 'page-cta-primary'
  ctaPortfolio.href = '/portfolio.html'
  ctaPortfolio.innerHTML = `<i class="fa-solid fa-photo-film" aria-hidden="true"></i> ${lang === 'zh' ? '看看我的作品' : 'View My Works'}`
  const ctaContact = document.createElement('a')
  ctaContact.className = 'page-cta-ghost'
  ctaContact.href = '/contact.html'
  ctaContact.innerHTML = `<i class="fa-solid fa-envelope" aria-hidden="true"></i> ${lang === 'zh' ? '和我聊天' : 'Contact Me'}`
  ctaGroup.append(ctaPortfolio, ctaContact)
  intro.appendChild(ctaGroup)

  shell.appendChild(intro)

  // Featured works section
  const div2 = document.createElement('div')
  div2.className = 'page-divider about-wide-divider'
  shell.appendChild(div2)
  const featured = artworks.filter(a => a.featured).length ? artworks.filter(a => a.featured) : artworks.slice(0, 6)
  mountMasonryGallery(shell, featured, { title: lang === 'zh' ? '精选作品' : 'Featured Works' })

  // Platform links section
  const platformsSection = document.createElement('section')
  platformsSection.className = 'about-platforms-section'
  platformsSection.style.backgroundImage = `url(${platformsBg})`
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
  const platformLinksData = [
    { label: lang === 'zh' ? '哔哩哔哩' : 'Bilibili', href: 'https://space.bilibili.com/110871903' },
    { label: lang === 'zh' ? '油管' : 'YouTube', href: 'https://youtube.com/@MengGe_KKD' },
    { label: lang === 'zh' ? 'P站' : 'Pixiv', href: 'https://www.pixiv.net/users/70363431' },
    { label: lang === 'zh' ? 'A站' : 'Artstation', href: 'https://www.artstation.com/mengge_kkd' }
  ]
  platformLinksData.forEach(({ label, href }) => {
    const link = document.createElement('a')
    link.className = 'about-platform-link-btn'
    link.href = href
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.innerHTML = `<i class="${getPlatformIcon(href)}" aria-hidden="true"></i><span>${label}</span>`
    platformLinks.appendChild(link)
  })
  cardInner.append(platformTitle, platformDesc, platformLinks)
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

renderPage()
registerPageRerender(renderPage)
