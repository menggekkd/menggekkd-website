/**
 * Portfolio page – reactive language handling.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountCarousel } from '../components/Carousel.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { artworks } from '../data/artworks.ts'
import { embeds } from '../data/embeds.ts'
import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'portfolio-page'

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

  const homeBtn = document.createElement('a')
  homeBtn.className = 'works-action-btn'
  homeBtn.href = '/'
  homeBtn.innerHTML = `<i class="fa-solid fa-house" aria-hidden="true"></i><span>${lang === 'zh' ? '返回主页' : 'Back to Home'}</span>`

  const aboutBtn = document.createElement('a')
  aboutBtn.className = 'works-action-btn'
  aboutBtn.href = '/about.html'
  aboutBtn.innerHTML = `<i class="icon-menggekkd-logo" aria-hidden="true"></i><span>${lang === 'zh' ? '关于萌哥' : 'About MengGe'}</span>`

  actions.append(homeBtn, aboutBtn)

  // ── Second row of buttons ──────────────────────────────────────────────
  const actionsToWorkPage = document.createElement('div')
  actionsToWorkPage.className = 'works-actions'
  actionsToWorkPage.style.marginTop = 'var(--space-4)'

  const btnIllustrations = document.createElement('a')
  btnIllustrations.className = 'works-action-btn'
  btnIllustrations.href = '/works/illustrations'
  btnIllustrations.innerHTML = `<i class="fa-solid fa-paintbrush" aria-hidden="true"></i><span>${lang === 'zh' ? '插画' : 'Illustrations'}</span>`

  const btn3D = document.createElement('a')
  btn3D.className = 'works-action-btn'
  btn3D.href = '/works/3d'
  btn3D.innerHTML = `<i class="fa-solid fa-cube" aria-hidden="true"></i><span>${lang === 'zh' ? '3D作品' : '3D Works'}</span>`

  const btnVideos = document.createElement('a')
  btnVideos.className = 'works-action-btn'
  btnVideos.href = '/works/videos'
  btnVideos.innerHTML = `<i class="fa-solid fa-play" aria-hidden="true"></i><span>${lang === 'zh' ? '视频&动画' : 'Videos & Animation'}</span>`

  actionsToWorkPage.append(btnIllustrations, btn3D, btnVideos)

  headerSection.append(heading, subheading, actions, actionsToWorkPage)
  wrapper.appendChild(headerSection)

  // ── Divider ───────────────────────────────────────────────────────────
  const divHeader = document.createElement('hr')
  divHeader.className = 'works-divider'
  wrapper.appendChild(divHeader)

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
  const div1 = document.createElement('hr')
  div1.className = 'portfolio-divider'
  wrapper.appendChild(div1)

  // Masonry gallery (all works)
  mountMasonryGallery(wrapper, artworks, { title: lang === 'zh' ? '全部作品' : 'All Works' })

  // Divider
  const div2 = document.createElement('hr')
  div2.className = 'portfolio-divider'
  wrapper.appendChild(div2)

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

renderPage()
registerPageRerender(renderPage)
