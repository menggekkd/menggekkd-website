// Portfolio page entry point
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
import { currentLang } from '../data/i18n.ts'

setupExternalLinkInterceptor()
import type { IProcessLayer } from '../components/WorkProcessView.ts'

// ── Mount global shell ────────────────────────────────────────────────────────
mountHeader()
mountFooter()

// ── Build portfolio page ──────────────────────────────────────────────────────
const app = document.getElementById('app')!
app.className = 'portfolio-page'

const wrapper = document.createElement('div')
wrapper.className = 'portfolio-container'

// Page heading
const lang = currentLang
const heading = document.createElement('h1')
heading.className = 'portfolio-page-title'
heading.textContent = lang === 'zh' ? '作品集' : 'Portfolio'

const subheading = document.createElement('p')
subheading.className = 'portfolio-page-subtitle'
subheading.textContent = lang === 'zh'
  ? '插画、3D 模型与创作内容'
  : 'Illustrations, 3D Models & Creative Works'

wrapper.append(heading, subheading)

// ── Carousel (featured) ───────────────────────────────────────────────────────
mountCarousel(wrapper, artworks, artworks, {
  title: lang === 'zh' ? '精选作品' : 'Featured',
  autoplay: true,
  autoplayInterval: 5000,
})

// ── Divider ───────────────────────────────────────────────────────────────────
const div1 = document.createElement('hr')
div1.className = 'portfolio-divider'
wrapper.appendChild(div1)

// ── Masonry gallery ───────────────────────────────────────────────────────────
mountMasonryGallery(wrapper, artworks, {
  title: lang === 'zh' ? '全部作品' : 'All Works',
})

// ── Divider ───────────────────────────────────────────────────────────────────
const div2 = document.createElement('hr')
div2.className = 'portfolio-divider'
wrapper.appendChild(div2)

// ── Embeds grid ───────────────────────────────────────────────────────────────
mountEmbedsGrid(wrapper, embeds, {
  title: lang === 'zh' ? '视频与 3D 展示' : 'Videos & 3D Embeds',
})

// ── Divider ───────────────────────────────────────────────────────────────────
const div3 = document.createElement('hr')
div3.className = 'portfolio-divider'
wrapper.appendChild(div3)

// ── Work Process View (demo) ──────────────────────────────────────────────────
// Each card is an autonomous WorkProcessView instance.
// Drag the slider at the bottom of each card to scrub through stages.
// Replace imageUrl values with actual process images when ready.
const processSection = document.createElement('section')
processSection.className = 'process-section'
processSection.id = 'process'

const processTitle = document.createElement('h2')
processTitle.className = 'process-section-title'
processTitle.textContent = lang === 'zh' ? '创作过程' : 'Work Process'
processSection.appendChild(processTitle)

const processGrid = document.createElement('div')
processGrid.className = 'process-grid'

// Demo cards — using placeholder artwork thumbnails as stand-in images.
// Replace with real process-stage image URLs when available.

/** Convert process layers to Artwork[] so the lightbox can consume them. */
function layersToArtworks(layers: IProcessLayer[]): Artwork[] {
  return layers.map((l, i) => ({
    id:          `process-${i}-${l.imageUrl}`,
    url:         l.imageUrl,
    thumbnail:   l.imageUrl,
    title:       l.label,
    description: '',
    date:        '',
    category:    'illustrations',
    aspectRatio: 16 / 9,
    featured:    false,
  }))
}

const processItems = [
  {
    title: lang === 'zh' ? '作品 1 制作过程' : 'Artwork 1 Process',
    desc:  lang === 'zh' ? '拖动滑块查看从线稿到最终效果的创作阶段' : 'Drag the slider to scrub through creation stages',
    layers: [
      { zIndex: 1, label: lang === 'zh' ? '线稿'    : 'Line Art',     imageUrl: artworks[0]?.thumbnail ?? '' },
      { zIndex: 2, label: lang === 'zh' ? '上色'    : 'Coloring',     imageUrl: artworks[1]?.thumbnail ?? '' },
      { zIndex: 3, label: lang === 'zh' ? '最终效果' : 'Final Render', imageUrl: artworks[4]?.thumbnail ?? '' },
    ],
  },
  {
    title: lang === 'zh' ? '作品 2 制作过程' : 'Artwork 2 Process',
    desc:  lang === 'zh' ? '拖动滑块查看从草稿到渲染的创作阶段' : 'Drag the slider to explore the 3D workflow',
    layers: [
      { zIndex: 1, label: lang === 'zh' ? '草稿' : 'Sketch',     imageUrl: artworks[2]?.thumbnail ?? '' },
      { zIndex: 2, label: lang === 'zh' ? '白模' : 'Base Model', imageUrl: artworks[3]?.thumbnail ?? '' },
      { zIndex: 3, label: lang === 'zh' ? '渲染' : 'Render',     imageUrl: artworks[5]?.thumbnail ?? '' },
    ],
  },
]

// Store instances for cleanup
const processViews: WorkProcessView[] = []

processItems.forEach(item => {
  // Outer card — embed-card visual style
  const card = document.createElement('div')
  card.className = 'process-card embed-card'

  // ── Media: WorkProcessView host ───────────────────────────────────────
  const host = document.createElement('div')
  host.className = 'process-host'

  const view = new WorkProcessView({ container: host, layers: item.layers })
  processViews.push(view)
  card.appendChild(host)

  // ── Card body: horizontal flex (text-block left, button right) ────────
  const body = document.createElement('div')
  body.className = 'embed-card-body process-card-body'

  // Text block wrapping title + description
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

  // Open-lightbox button — right side, vertically centered with text block
  const openBtn = document.createElement('button')
  openBtn.className = 'process-open-btn'
  openBtn.setAttribute('aria-label', lang === 'zh' ? '在灯箱中查看' : 'Open in lightbox')
  openBtn.innerHTML = '<i class="fa-solid fa-expand" aria-hidden="true"></i>'
  openBtn.addEventListener('click', () => {
    const list = layersToArtworks(item.layers)
    openLightbox(list[0].id, list)
  })

  body.append(textBlock, openBtn)
  card.appendChild(body)
  processGrid.appendChild(card)
})


processSection.appendChild(processGrid)
wrapper.appendChild(processSection)

app.appendChild(wrapper)

// Destroy all instances on page unload to prevent memory leaks
window.addEventListener('pagehide', () => {
  processViews.forEach(v => v.destroy())
}, { once: true })

