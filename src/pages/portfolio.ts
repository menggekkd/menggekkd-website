/**
 * Portfolio page – reactive language handling.
 * Refactored to use reusable component factories.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountCarousel } from '../components/Carousel.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { createButton } from '../components/Button.ts'
import { createDivider } from '../components/Divider.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { embeds as builtInEmbeds } from '../data/embeds.ts'
import { getMergedArtworks, getMergedEmbeds, initPublicContent } from '../shared/content/publicContent.ts'
import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

async function renderPage(): Promise<void> {
  await initPublicContent()
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'portfolio-page'

  // Use merged data (built-in + admin overrides) for real-time updates
  const artworks = getMergedArtworks(builtInArtworks)
  const embeds = getMergedEmbeds(builtInEmbeds)

  const wrapper = document.createElement('div')
  wrapper.className = 'portfolio-container'

  // ── Page Header ───────────────────────────────────────────────────────
  const headerSection = document.createElement('section')
  headerSection.className = 'works-header'

  const heading = document.createElement('h1')
  heading.className = 'works-title'
  heading.textContent = lang === 'zh' ? '作品集' : 'Portfolio'

  const subheading = document.createElement('p')
  subheading.className = 'works-desc'
  subheading.textContent = lang === 'zh'
    ? '插画、3D 模型与创作内容'
    : 'Illustrations, 3D Models & Creative Works'

  const actions = document.createElement('div')
  actions.className = 'works-actions'

  actions.appendChild(createButton({
    variant: 'icon-label',
    label: lang === 'zh' ? '返回主页' : 'Back to Home',
    iconClass: 'fa-solid fa-house',
    href: '/',
    className: 'works-action-btn',
  }))
  actions.appendChild(createButton({
    variant: 'icon-label',
    label: lang === 'zh' ? '关于萌哥' : 'About MengGe',
    iconClass: 'icon-menggekkd-logo',
    href: '/about.html',
    className: 'works-action-btn',
  }))

  // ── Second row of buttons ──────────────────────────────────────────────
  const actionsToWorkPage = document.createElement('div')
  actionsToWorkPage.className = 'works-actions'
  actionsToWorkPage.style.marginTop = 'var(--space-4)'

  const workBtns: Array<{ labelZh: string; labelEn: string; icon: string; href: string }> = [
    { labelZh: '插画', labelEn: 'Illustrations', icon: 'fa-solid fa-paintbrush', href: '/works/illustrations' },
    { labelZh: '3D作品', labelEn: '3D Works', icon: 'fa-solid fa-cube', href: '/works/3d' },
    { labelZh: '视频&动画', labelEn: 'Videos & Animation', icon: 'fa-solid fa-play', href: '/works/videos' },
  ]
  workBtns.forEach(b => {
    actionsToWorkPage.appendChild(createButton({
      variant: 'icon-label',
      label: lang === 'zh' ? b.labelZh : b.labelEn,
      iconClass: b.icon,
      href: b.href,
      className: 'works-action-btn',
    }))
  })

  headerSection.append(heading, subheading, actions, actionsToWorkPage)
  wrapper.appendChild(headerSection)

  // ── Divider ───────────────────────────────────────────────────────────
  wrapper.appendChild(createDivider('works-divider'))

  // ── Creative Statement ────────────────────────────────────────────────
  const creativeStatement = document.createElement('p')
  creativeStatement.className = 'works-creative-statement'
  creativeStatement.innerHTML = lang === 'zh'
    ? '所有作品均属于萌哥坑坑哒所有。' + '<br>' +
      '严禁转载至其他平台或用于NFT、AI训练等任何侵权用途！'
    : 'All works are copyrighted by 萌哥坑坑哒（MengGe_KKD）.' + '<br>' +
      'Reposting to other platforms or using them for NFTs, AI training, or any other infringing purposes is strictly prohibited!'

  wrapper.appendChild(creativeStatement)

  // Carousel (featured)
  mountCarousel(wrapper, artworks, artworks, {
    title: lang === 'zh' ? '精选作品' : 'Featured',
    autoplay: true,
    autoplayInterval: 5000,
  })

  // Divider
  wrapper.appendChild(createDivider('portfolio-divider'))

  // Masonry gallery (all works)
  mountMasonryGallery(wrapper, artworks, { title: lang === 'zh' ? '全部作品' : 'All Works' })

  // Divider
  wrapper.appendChild(createDivider('portfolio-divider'))

  // Embeds grid (videos & 3D)
  mountEmbedsGrid(wrapper, embeds, { title: lang === 'zh' ? '视频与 3D 展示' : 'Videos & 3D Embeds' })


  app.appendChild(wrapper)

  // Clean up listener when unmounted
  window.addEventListener('pagehide', () => {
    // any cleanup here
  }, { once: true })

  updateSEO({
    title: lang === 'zh' ? '作品集' : 'Portfolio',
    description: lang === 'zh' ? '萌哥的插画、3D 模型与创作内容。' : 'MengGe\'s Illustrations, 3D Models & Creative Works.',
    canonicalPath: '/portfolio.html'
  })
}

async function init() {
  await initPublicContent()
  renderPage()
  registerPageRerender(renderPage)
  window.addEventListener('admin-data-changed', () => renderPage())
}
init()
