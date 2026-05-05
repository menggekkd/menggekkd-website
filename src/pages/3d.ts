import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { WorkProcessView } from '../components/WorkProcessView.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { artworks } from '../data/artworks.ts'
import { embeds } from '../data/embeds.ts'
import { currentLang } from '../data/i18n.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

const app = document.getElementById('app')!
app.className = 'works-page'

const wrapper = document.createElement('div')
wrapper.className = 'works-container'

// ── Page Header ───────────────────────────────────────────────────────
const headerSection = document.createElement('section')
headerSection.className = 'works-header'

const lang = currentLang
const title = document.createElement('h1')
title.className = 'works-title'
title.textContent = lang === 'zh' ? '3D 作品' : '3D Works'

const desc = document.createElement('p')
desc.className = 'works-desc'
desc.textContent = lang === 'zh'
  ? '这是我的 3D 模型与渲染作品集，包含人物建模、资产以及实时互动演示。'
  : 'A collection of my 3D models and renders, featuring character modeling, assets, and real-time interactive demos.'

const btn = document.createElement('a')
btn.className = 'works-action-btn'
btn.href = '/portfolio.html'
btn.innerHTML = `<i class="fa-solid fa-arrow-left"></i><span>${lang === 'zh' ? '返回作品集' : 'Back to Works'}</span>`

headerSection.append(title, desc, btn)
wrapper.appendChild(headerSection)

// ── Divider ───────────────────────────────────────────────────────────
const div1 = document.createElement('hr')
div1.className = 'works-divider'
wrapper.appendChild(div1)

// ── Content Module ────────────────────────────────────────────────────
const contentModule = document.createElement('div')
contentModule.className = 'works-content'

// 1. Process View (Dummy Data)
const processContainer = document.createElement('div')
processContainer.style.marginBottom = 'var(--space-9)'
contentModule.appendChild(processContainer)

const processLayers = [
  { imageUrl: 'https://picsum.photos/id/1015/1200/800', label: 'Wireframe', zIndex: 1 },
  { imageUrl: 'https://picsum.photos/id/1016/1200/800', label: 'Flat Color', zIndex: 2 },
  { imageUrl: 'https://picsum.photos/id/1018/1200/800', label: 'Final Render', zIndex: 3 }
]
new WorkProcessView({
  container: processContainer,
  layers: processLayers
})

// 2. 3D Render Gallery
const threeDWorks = artworks.filter(a => a.category === '3d')
if (threeDWorks.length > 0) {
  mountMasonryGallery(contentModule, threeDWorks, {
    title: lang === 'zh' ? '静态渲染' : 'Static Renders'
  })
}

// 3. Sketchfab Embeds
const sketchfabEmbeds = embeds.filter(e => e.type === 'sketchfab')
if (sketchfabEmbeds.length > 0) {
  mountEmbedsGrid(contentModule, sketchfabEmbeds, {
    title: lang === 'zh' ? '互动模型 (Sketchfab)' : 'Interactive Models (Sketchfab)'
  })
}

wrapper.appendChild(contentModule)
app.appendChild(wrapper)
