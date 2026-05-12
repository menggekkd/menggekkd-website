/**
 * 3D Works page – reactive language handling.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { WorkProcessView } from '../components/WorkProcessView.ts'
import { openLightbox } from '../components/Lightbox.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import type { Artwork } from '../data/artworks.ts'
import { artworks } from '../data/artworks.ts'
import { embeds } from '../data/embeds.ts'
import { getLang } from '../data/i18n.ts'
import type { IProcessLayer } from '../components/WorkProcessView.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'works-page'

  const wrapper = document.createElement('div')
  wrapper.className = 'works-container'

  // ── Page Header ───────────────────────────────────────────────────────
  const headerSection = document.createElement('section')
  headerSection.className = 'works-header'

  const title = document.createElement('h1')
  title.className = 'works-title'
  title.textContent = lang === 'zh' ? '3D 作品' : '3D Works'

  const desc = document.createElement('p')
  desc.className = 'works-desc'
  desc.textContent = lang === 'zh'
    ? '这里是萌哥的3D作品。'
    : 'Here are MengGe’s 3D works.'

  const actions = document.createElement('div')
  actions.className = 'works-actions'

  const btn = document.createElement('a')
  btn.className = 'works-action-btn'
  btn.href = '/portfolio.html'
  btn.innerHTML = `<i class="fa-solid fa-arrow-left" aria-hidden="true"></i><span>${lang === 'zh' ? '返回作品集' : 'Back to Portfolio'}</span>`

  actions.appendChild(btn)
  headerSection.append(title, desc, actions)
  wrapper.appendChild(headerSection)

  // ── Divider ───────────────────────────────────────────────────────────
  const div1 = document.createElement('hr')
  div1.className = 'works-divider'
  wrapper.appendChild(div1)

  // ── Content Module ────────────────────────────────────────────────────
  const contentModule = document.createElement('div')
  contentModule.className = 'works-content'

  function appendDivider(container: HTMLElement): void {
    const divider = document.createElement('hr')
    divider.className = 'works-divider works-divider--section'
    container.appendChild(divider)
  }

  function processLayersToArtworks(title: string, layers: IProcessLayer[]): Artwork[] {
    return layers.map((layer, index) => ({
      id: `3d-process-${title}-${index}`,
      url: layer.imageUrl,
      thumbnail: layer.imageUrl,
      title: `${title} - ${layer.label}`,
      description: '',
      date: '2026-01-01',
      category: '3d',
      aspectRatio: 16 / 9,
      featured: false,
    }))
  }

  const processItems: Array<{ title: string; description: string; layers: IProcessLayer[] }> = [
    {
      title: 'Silencer Internal Components',
      description: lang === 'zh' ? '线框、白模与渲染图的阶段对比。' : 'Compare wireframe, solid view, and final render.',
      layers: [
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/SilencerInternalComponents_Wireframe.webp', label: lang === 'zh' ? '线框' : 'Wireframe', zIndex: 1 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/SilencerInternalComponents_Solid.webp', label: lang === 'zh' ? '白模' : 'Solid', zIndex: 2 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/SilencerInternalComponents_Rendered.webp', label: lang === 'zh' ? '渲染' : 'Rendered', zIndex: 3 },
      ],
    },
    {
      title: 'BMO',
      description: lang === 'zh' ? '从线框到材质渲染的制作阶段。' : 'From wireframe to material render.',
      layers: [
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/BMO_Solid.webp', label: { zh: '白模', en: 'Solid' }, zIndex: 1 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/BMO_Rendered.webp', label: { zh: '渲染', en: 'Rendered' }, zIndex: 2 },
      ],
    },
    {
      title: 'Pomni',
      description: lang === 'zh' ? '线框、白模、绑定控件与渲染图的阶段对比。' : 'Compare wireframe, solid view, rig, and final render.',
      layers: [
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/Pomni_Wireframe.webp', label: { zh: '线框', en: 'Wireframe' }, zIndex: 1 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/Pomni_Solid.webp', label: { zh: '白模', en: 'Solid' }, zIndex: 2 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/rig-controller/Pomni_RigController.webp', label: { zh: '绑定控件', en: 'Rig Controller' }, zIndex: 3 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/Pomni_Rendered.webp', label: { zh: '渲染', en: 'Rendered' }, zIndex: 4 },
      ],
    },
    {
      title: 'Pancake',
      description: lang === 'zh' ? '线框、白模与渲染图的阶段对比。' : 'Compare wireframe, solid view, and final render.',
      layers: [
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/Pancake_Wireframe.webp', label: { zh: '线框', en: 'Wireframe' }, zIndex: 1 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/Pancake_Solid.webp', label: { zh: '白模', en: 'Solid' }, zIndex: 2 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/Pancake_Rendered.webp', label: { zh: '渲染', en: 'Rendered' }, zIndex: 3 },
      ],
    },
    {
      title: 'Cake',
      description: lang === 'zh' ? '对比不同制作阶段的形体和材质表现。' : 'Compare form and material treatment across stages.',
      layers: [
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/Cake_Wireframe.webp', label: { zh: '线框', en: 'Wireframe' }, zIndex: 1 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/Cake_Solid.webp', label: { zh: '白模', en: 'Solid' }, zIndex: 2 },
        { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/Cake_Rendered.webp', label: { zh: '渲染', en: 'Rendered' }, zIndex: 3 },
      ],
    },
  ]

  const processViews: WorkProcessView[] = []

  function mountProcessSection(container: HTMLElement): void {
    if (!processItems.length) return
    const section = document.createElement('section')
    section.className = 'works-process-section'
    const sectionTitle = document.createElement('h2')
    sectionTitle.className = 'works-section-title'
    sectionTitle.textContent = lang === 'zh' ? '制作阶段' : 'Work Process'
    section.appendChild(sectionTitle)
    const grid = document.createElement('div')
    grid.className = 'works-process-grid'
    processItems.forEach(item => {
      const card = document.createElement('article')
      card.className = 'works-process-card embed-card'
      const host = document.createElement('div')
      host.className = 'works-process-host'
      const processArtworks = processLayersToArtworks(item.title, item.layers)
      const view = new WorkProcessView({
        container: host,
        layers: item.layers,
        onLayerClick: (layer) => {
          const target = processArtworks.find(aw => aw.url === layer.imageUrl) ?? processArtworks[0]
          openLightbox(target.id, processArtworks)
        },
      })
      processViews.push(view)
      const openBtn = document.createElement('button')
      openBtn.className = 'works-process-open-link'
      openBtn.type = 'button'
      openBtn.setAttribute('aria-label', lang === 'zh' ? `放大查看 ${item.title}` : `Open ${item.title}`)
      openBtn.innerHTML = '<i class="fa-solid fa-expand" aria-hidden="true"></i>'
      openBtn.addEventListener('click', (event) => {
        event.stopPropagation()
        const target = processArtworks[processArtworks.length - 1] ?? processArtworks[0]
        openLightbox(target.id, processArtworks)
      })
      host.appendChild(openBtn)
      const body = document.createElement('div')
      body.className = 'embed-card-body'
      const titleEl = document.createElement('h3')
      titleEl.className = 'embed-card-title'
      titleEl.textContent = item.title
      const descEl = document.createElement('p')
      descEl.className = 'embed-card-desc'
      descEl.textContent = item.description
      body.append(titleEl, descEl)
      card.append(host, body)
      grid.appendChild(card)
    })
    section.appendChild(grid)
    container.appendChild(section)
  }

  // 1. 3D Render Gallery
  const threeDWorks = artworks.filter(a => a.category === '3d')
  if (threeDWorks.length > 0) {
    mountMasonryGallery(contentModule, threeDWorks, { title: lang === 'zh' ? '静态渲染' : 'Static Renders' })
  }

  appendDivider(contentModule)
  mountProcessSection(contentModule)
  appendDivider(contentModule)

  // 2. Sketchfab Embeds
  const sketchfabEmbeds = embeds.filter(e => e.type === 'sketchfab')
  if (sketchfabEmbeds.length > 0) {
    mountEmbedsGrid(contentModule, sketchfabEmbeds, { title: lang === 'zh' ? '互动模型' : 'Interactive Models' })
  }

  wrapper.appendChild(contentModule)
  app.appendChild(wrapper)

  updateSEO({
    title: lang === 'zh' ? '3D 作品' : '3D Works',
    description: lang === 'zh' ? '这里是萌哥的3D作品。' : 'Here are MengGe’s 3D works.',
    canonicalPath: '/3d.html'
  })

  // Cleanup on unload
  window.addEventListener('pagehide', () => {
    processViews.forEach(view => view.destroy())
  }, { once: true })
}

renderPage()
registerPageRerender(renderPage)
