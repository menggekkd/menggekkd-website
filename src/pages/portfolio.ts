// Portfolio page entry point
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountCarousel } from '../components/Carousel.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { artworks } from '../data/artworks.ts'
import { embeds } from '../data/embeds.ts'
import { currentLang } from '../data/i18n.ts'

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

app.appendChild(wrapper)
