/**
 * Portfolio page – reactive language handling.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountCarousel } from '../components/Carousel.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { WorkProcessView } from '../components/WorkProcessView.ts'
import { openLightbox } from '../components/Lightbox.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import type { Artwork } from '../data/artworks.ts'
import { artworks } from '../data/artworks.ts'
import { embeds } from '../data/embeds.ts'
import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'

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
  aboutBtn.innerHTML = `<i class="fa-solid fa-user" aria-hidden="true"></i><span>${lang === 'zh' ? '关于萌哥' : 'About MengGe'}</span>`

  actions.append(homeBtn, aboutBtn)
  headerSection.append(heading, subheading, actions)
  wrapper.appendChild(headerSection)

  // ── Divider ───────────────────────────────────────────────────────────
  const divHeader = document.createElement('hr')
  divHeader.className = 'works-divider'
  wrapper.appendChild(divHeader)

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

  // Divider
  const div3 = document.createElement('hr')
  div3.className = 'portfolio-divider'
  wrapper.appendChild(div3)

  // Work Process section (demo)
  const processSection = document.createElement('section')
  processSection.className = 'process-section'
  processSection.id = 'process'

  const processTitle = document.createElement('h2')
  processTitle.className = 'process-section-title'
  processTitle.textContent = lang === 'zh' ? '创作过程' : 'Work Process'
  processSection.appendChild(processTitle)

  const processGrid = document.createElement('div')
  processGrid.className = 'process-grid'

  // Helper to convert layers to artworks for lightbox
  function layersToArtworks(layers: any[]): Artwork[] {
    return layers.map((l, i) => ({
      id: `process-${i}-${l.imageUrl}`,
      url: l.imageUrl,
      thumbnail: l.imageUrl,
      title: l.label,
      description: '',
      date: '',
      category: 'illustrations',
      aspectRatio: 16 / 9,
      featured: false,
    }))
  }

  const processItems = [
    {
      title: lang === 'zh' ? '作品 1 制作过程' : 'Artwork 1 Process',
      desc: lang === 'zh' ? '拖动滑块查看从线稿到最终效果的创作阶段' : 'Drag the slider to scrub through creation stages',
      layers: [
        { zIndex: 1, label: { zh: '线稿', en: 'Line Art' }, imageUrl: artworks[0]?.thumbnail ?? '' },
        { zIndex: 2, label: { zh: '上色', en: 'Coloring' }, imageUrl: artworks[1]?.thumbnail ?? '' },
        { zIndex: 3, label: { zh: '最终效果', en: 'Final Render' }, imageUrl: artworks[4]?.thumbnail ?? '' },
      ],
    },
    {
      title: lang === 'zh' ? '作品 2 制作过程' : 'Artwork 2 Process',
      desc: lang === 'zh' ? '拖动滑块查看从草稿到渲染的创作阶段' : 'Drag the slider to explore the 3D workflow',
      layers: [
        { zIndex: 1, label: { zh: '草稿', en: 'Sketch' }, imageUrl: artworks[2]?.thumbnail ?? '' },
        { zIndex: 2, label: { zh: '白模', en: 'Base Model' }, imageUrl: artworks[3]?.thumbnail ?? '' },
        { zIndex: 3, label: { zh: '渲染', en: 'Render' }, imageUrl: artworks[5]?.thumbnail ?? '' },
      ],
    },
  ]

  const processViews: WorkProcessView[] = []

  processItems.forEach(item => {
    const card = document.createElement('div')
    card.className = 'process-card embed-card'

    const host = document.createElement('div')
    host.className = 'process-host'
    const view = new WorkProcessView({ container: host, layers: item.layers })
    processViews.push(view)

    const body = document.createElement('div')
    body.className = 'embed-card-body process-card-body'

    const textBlock = document.createElement('div')
    textBlock.className = 'process-card-text'
    const titleEl = document.createElement('h3')
    titleEl.className = 'embed-card-title'
    titleEl.textContent = item.title
    textBlock.appendChild(titleEl)
    if (item.desc) {
      const descEl = document.createElement('p')
      descEl.className = 'embed-card-desc'
      descEl.textContent = item.desc
      textBlock.appendChild(descEl)
    }

    const openBtn = document.createElement('button')
    openBtn.className = 'process-open-btn'
    openBtn.setAttribute('aria-label', lang === 'zh' ? '在灯箱中查看' : 'Open in lightbox')
    openBtn.innerHTML = '<i class="fa-solid fa-expand" aria-hidden="true"></i>'
    openBtn.addEventListener('click', () => {
      const list = layersToArtworks(item.layers)
      openLightbox(list[0].id, list)
    })

    body.append(textBlock, openBtn)
    card.append(host, body)
    processGrid.appendChild(card)
  })

  processSection.appendChild(processGrid)
  wrapper.appendChild(processSection)

  app.appendChild(wrapper)

  // Cleanup
  window.addEventListener('pagehide', () => {
    processViews.forEach(v => v.destroy())
  }, { once: true })
}

renderPage()
registerPageRerender(renderPage)
