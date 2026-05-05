// About page entry point
import '../style.css'
import '../styles/pages.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { currentLang } from '../data/i18n.ts'
import platformsBg from '../assets/ui/background/BG_WarmthFromMiku.webp'

setupExternalLinkInterceptor()
import { artworks } from '../data/artworks.ts'

const lang = currentLang

mountHeader()
mountFooter()

const app = document.getElementById('app')!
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

// Avatar slot — replace src with real image path; placeholder shows icon
const avatarWrap = document.createElement('div')
avatarWrap.className = 'about-avatar-wrap'

const avatarImg = document.createElement('img')
avatarImg.className = 'about-avatar'
avatarImg.src    = new URL('../assets/icons/profile/MengGe_KKD.webp', import.meta.url).href
avatarImg.alt    = 'MenggeKKD avatar'
avatarImg.loading = 'lazy'

// Fallback icon shown when image fails / not available
const avatarFallback = document.createElement('div')
avatarFallback.className = 'about-avatar-fallback'
avatarFallback.innerHTML = '<i class="fa-solid fa-user" aria-hidden="true"></i>'
avatarImg.addEventListener('error', () => {
  avatarImg.style.display   = 'none'
  avatarFallback.style.display = 'flex'
})
avatarWrap.append(avatarImg, avatarFallback)

// Title text block
const heroText = document.createElement('div')
heroText.className = 'about-hero-text'

const eyebrow = document.createElement('p')
eyebrow.className = 'page-eyebrow'
eyebrow.textContent = lang === 'zh' ? '关于我' : 'About Me'

const titleEl = document.createElement('h1')
titleEl.className = 'page-title'
titleEl.innerHTML = lang === 'zh' 
  ? '嗨，我是萌哥坑坑哒！<span style="white-space: nowrap">(・ω・)ノ</span>' 
  : "Hi, I'm MengGe_KKD! <span style=\"white-space: nowrap\">(・ω・)ノ</span>"

heroText.append(eyebrow, titleEl)
hero.append(avatarWrap, heroText)
intro.appendChild(hero)

// ── Divider ───────────────────────────────────────────────────────────────────
const div1 = document.createElement('div')
div1.className = 'page-divider'
intro.appendChild(div1)

// ── Bio paragraphs ────────────────────────────────────────────────────────────
const bio = document.createElement('div')
bio.className = 'about-bio'

const paragraphs = lang === 'zh'
  ? [
      `萌哥只是个普通的<mark>画师</mark>和<mark>3D建模人</mark>。`,
      `你可以叫我萌哥。`,
      `对游戏有着浓厚的兴趣，爱好画画和3D建模，无畏折腾。`,
      `除了画画，我也会学习一些新事物，例如游戏引擎和一些小工具。`,
    ]
  : [
      `MengGe_KKD (萌哥坑坑哒) is a <mark>2D</mark> and <mark>3D</mark> Artist from China.`,
      `You can call me MengGe.`,
      `I have a strong interest in games and enjoy drawing, 3D modeling, and trying new things.`,
      `Besides drawing, I also enjoy learning new things, such as game engines and small tools.`,
    ]

paragraphs.forEach(html => {
  const p = document.createElement('p')
  p.innerHTML = html
  bio.appendChild(p)
})
intro.appendChild(bio)

// ── Helper: build a tag group row ─────────────────────────────────────────────
function makeTagGroup(
  groupLabel: string,
  tags: Array<{ icon?: string; image?: string; label: string }>
): HTMLElement {
  const group = document.createElement('div')
  group.className = 'about-tag-group'

  const glbl = document.createElement('p')
  glbl.className = 'about-tag-group-label'
  glbl.textContent = groupLabel

  const row = document.createElement('div')
  row.className = 'about-tags'

  tags.forEach((tagItem) => {
    const tag = document.createElement('span')
    tag.className = 'about-tag'
    
    let mediaHtml = ''
    if (tagItem.image) {
      mediaHtml = `<img src="${tagItem.image}" alt="" class="about-tag-img" aria-hidden="true" loading="lazy" />`
    } else if (tagItem.icon) {
      mediaHtml = `<i class="${tagItem.icon}" aria-hidden="true"></i>`
    }

    tag.innerHTML = `${mediaHtml}${tagItem.label}`
    row.appendChild(tag)
  })

  group.append(glbl, row)
  return group
}

// ── Skill tags ────────────────────────────────────────────────────────────────
const skillTags = lang === 'zh'
  ? [
      { icon: 'fa-solid fa-paintbrush',     label: '插画' },
      { icon: 'fa-solid fa-cube',           label: '3D 建模' },
      { icon: 'fa-solid fa-bezier-curve',   label: '数字绘画' },
      { icon: 'fa-solid fa-palette',        label: '绘画' },
      { icon: 'fa-solid fa-film',           label: '动画' },
      { icon: 'fa-solid fa-gamepad',        label: '游戏' },
    ]
  : [
      { icon: 'fa-solid fa-paintbrush',     label: 'Illustration' },
      { icon: 'fa-solid fa-cube',           label: '3D Modeling' },
      { icon: 'fa-solid fa-bezier-curve',   label: 'Digital Painting' },
      { icon: 'fa-solid fa-palette',        label: 'Drawing' },
      { icon: 'fa-solid fa-film',           label: 'Animation' },
      { icon: 'fa-solid fa-gamepad',        label: 'Games' },
    ]

intro.appendChild(makeTagGroup(lang === 'zh' ? '技能' : 'SKILLS', skillTags))

// ── Software tags (Categorized) ──────────────────────────────────────────────────
const software2D = [
  { image: new URL('../assets/icons/software/Icon-software_ClipStudioPaint.webp', import.meta.url).href,     label: 'Clip Studio Paint' },
  { image: new URL('../assets/icons/software/Icon-software_Procreate.webp', import.meta.url).href,           label: 'Procreate' },
  { image: new URL('../assets/icons/software/Icon-software_Affinity.webp', import.meta.url).href,            label: 'Affinity' },
  { image: new URL('../assets/icons/software/Icon-software_Photoshop.webp', import.meta.url).href,           label: 'Photoshop' },
  { image: new URL('../assets/icons/software/Icon-software_Illustrator.webp', import.meta.url).href,         label: 'Illustrator' },
  { image: new URL('../assets/icons/software/Icon-software_Figma.webp', import.meta.url).href,               label: 'Figma' },
]

const software3D = [
  { image: new URL('../assets/icons/software/Icon-software_Blender.webp', import.meta.url).href,             label: 'Blender' },
  { image: new URL('../assets/icons/software/Icon-software_ZBrush.webp', import.meta.url).href,              label: 'ZBrush' },
  { image: new URL('../assets/icons/software/Icon-software_Substance3DPainter.webp', import.meta.url).href,  label: 'Substance Painter' },
  { image: new URL('../assets/icons/software/Icon-software_UnrealEngine.webp', import.meta.url).href,        label: 'Unreal Engine' },
  { image: new URL('../assets/icons/software/Icon-software_UnityEngine.webp', import.meta.url).href,         label: 'Unity' },
  { image: new URL('../assets/icons/software/Icon-software_3dsMax.webp', import.meta.url).href,              label: '3ds Max' },
]

const softwareOther = [
  { image: new URL('../assets/icons/software/Icon-software_DaVinciResolve.webp', import.meta.url).href,      label: 'DaVinci Resolve' },
  { image: new URL('../assets/icons/software/Icon-software_AfterEffects.webp', import.meta.url).href,        label: 'After Effects' },
]

intro.appendChild(makeTagGroup(lang === 'zh' ? '平面软件' : '2D SOFTWARE', software2D))
intro.appendChild(makeTagGroup(lang === 'zh' ? '三维软件' : '3D SOFTWARE', software3D))
intro.appendChild(makeTagGroup(lang === 'zh' ? '视频 & 动画' : 'VIDEO & ANIMATION', softwareOther))

// ── Social media icon buttons (Customizable for hero section) ─────────────────
const heroSocialLinks = [
  { icon: 'fa-brands fa-bilibili',   label: 'Bilibili',    href: 'https://space.bilibili.com/110871903' },
  { icon: 'fa-brands fa-pixiv',      label: 'Pixiv',       href: 'https://pixiv.net/users/70363431' },
  { icon: 'fa-brands fa-artstation', label: 'Artstation',  href: 'https://www.artstation.com/mengge_kkd' },
  { icon: 'fa-brands fa-youtube',    label: 'Youtube',     href: 'https://youtube.com/@menggekkd' },
  { icon: 'fa-brands fa-x-twitter',  label: 'X / Twitter', href: 'https://x.com/MengGekkd' },
]

const socialRow = document.createElement('div')
socialRow.className = 'about-social-icons'

heroSocialLinks.forEach(({ icon, label, href }) => {
  const btn = document.createElement('a')
  btn.className = 'about-social-icon-btn'
  btn.href   = href
  btn.target = '_blank'
  btn.rel    = 'noopener noreferrer'
  btn.setAttribute('aria-label', label)
  btn.innerHTML = `<i class="${icon}" aria-hidden="true"></i>`
  socialRow.appendChild(btn)
})
intro.appendChild(socialRow)

// ── CTA buttons ───────────────────────────────────────────────────────────────
const ctaGroup = document.createElement('div')
ctaGroup.className = 'page-cta-group'

const ctaPortfolio = document.createElement('a')
ctaPortfolio.className = 'page-cta-primary'
ctaPortfolio.href = '/portfolio.html'
ctaPortfolio.innerHTML = `<i class="fa-solid fa-images" aria-hidden="true"></i>
  ${lang === 'zh' ? '看看我的作品' : 'View My Works'}`

const ctaContact = document.createElement('a')
ctaContact.className = 'page-cta-ghost'
ctaContact.href = '/contact.html'
ctaContact.innerHTML = `<i class="fa-solid fa-envelope" aria-hidden="true"></i>
  ${lang === 'zh' ? '和我聊天' : 'Contact Me'}`

ctaGroup.append(ctaPortfolio, ctaContact)
intro.appendChild(ctaGroup)

shell.appendChild(intro)

// ════════════════════════════════════════════════════════════════════════════
// FEATURED WORKS (full shell width)
// ════════════════════════════════════════════════════════════════════════════
const div2 = document.createElement('div')
div2.className = 'page-divider about-wide-divider'
shell.appendChild(div2)

// Use featured artworks; fall back to all if none are flagged
const featured = artworks.filter(a => a.featured).length
  ? artworks.filter(a => a.featured)
  : artworks.slice(0, 6)

mountMasonryGallery(shell, featured, {
  title: lang === 'zh' ? '精选作品' : 'Featured Works',
})

app.appendChild(shell)

// ════════════════════════════════════════════════════════════════════════════
// "WHERE DO I POST?" SECTION (Full width, independent of shell)
// ════════════════════════════════════════════════════════════════════════════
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

// Customizable platform links
const platformLinksData = [
  { icon: 'fa-brands fa-bilibili',   label: lang === 'zh' ? '哔哩哔哩' : 'Bilibili', href: 'https://space.bilibili.com/110871903' },
  { icon: 'fa-brands fa-youtube',    label: 'YouTube', href: 'https://youtube.com/@MengGe_KKD' },
  { icon: 'fa-brands fa-pixiv',      label: 'Pixiv', href: 'https://pixiv.net/users/70363431' },
  { icon: 'fa-brands fa-artstation', label: 'Artstation', href: 'https://www.artstation.com/mengge_kkd' },
]

platformLinksData.forEach(({ icon, label, href }) => {
  const link = document.createElement('a')
  link.className = 'about-platform-link-btn'
  link.href   = href
  link.target = '_blank'
  link.rel    = 'noopener noreferrer'
  link.innerHTML = `<i class="${icon}" aria-hidden="true"></i><span>${label}</span>`
  platformLinks.appendChild(link)
})

cardInner.append(platformTitle, platformDesc, platformLinks)
platformsSection.appendChild(cardInner)

app.appendChild(platformsSection)
