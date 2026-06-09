/**
 * 3D Works page – reactive language handling.
 * Refactored to use reusable component factories.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { WorkProcessView } from '../components/WorkProcessView.ts'
import { openLightbox } from '../components/Lightbox.ts'
import { createButton } from '../components/Button.ts'
import { createDivider } from '../components/Divider.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import type { Artwork } from '../data/artworks.ts'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { embeds as builtInEmbeds } from '../data/embeds.ts'
import { workProcesses as builtInWorkProcesses } from '../data/work-process.ts'
import { getMergedArtworks, getMergedEmbeds, getMergedWorkProcesses, initPublicContent } from '../shared/content/publicContent.ts'
import { getLang, getLocalized, type LocalizedString } from '../data/i18n.ts'
import type { IProcessLayer } from '../components/WorkProcessView.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

async function renderPage(): Promise<void> {
  await initPublicContent()
  const artworks = getMergedArtworks(builtInArtworks)
  const workProcesses = getMergedWorkProcesses(builtInWorkProcesses)
  const embeds = getMergedEmbeds(builtInEmbeds)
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

  actions.appendChild(createButton({
    variant: 'icon-label',
    label: lang === 'zh' ? '返回主页' : 'Back to Home',
    iconClass: 'fa-solid fa-house',
    href: '/',
    className: 'works-action-btn',
  }))
  actions.appendChild(createButton({
    variant: 'icon-label',
    label: lang === 'zh' ? '返回作品集' : 'Back to Portfolio',
    iconClass: 'fa-solid fa-photo-film',
    href: '/portfolio.html',
    className: 'works-action-btn',
  }))
  headerSection.append(title, desc, actions)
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

  // ── Content Module ────────────────────────────────────────────────────
  const contentModule = document.createElement('div')
  contentModule.className = 'works-content'

  function appendDivider(container: HTMLElement): void {
    const divider = document.createElement('hr')
    divider.className = 'works-divider works-divider--section'
    container.appendChild(divider)
  }

  function processLayersToArtworks(title: LocalizedString, layers: IProcessLayer[]): Artwork[] {
    const titleEn = getLocalized(title, 'en')
    const titleZh = getLocalized(title, 'zh')
    
    return layers.map((layer, index) => {
      const labelEn = getLocalized(layer.label, 'en')
      const labelZh = getLocalized(layer.label, 'zh')
      return {
        id: `3d-process-${titleEn.replace(/\s+/g, '-')}-${index}`,
        url: layer.imageUrl,
        thumbnail: layer.imageUrl,
        title: {
          en: `${titleEn} - ${labelEn}`,
          zh: `${titleZh} - ${labelZh}`
        },
        description: { en: '', zh: '' },
        date: '2026-01-01',
        category: '3d',
        aspectRatio: 16 / 9,
        featured: false,
      }
    })
  }

  const processViews: WorkProcessView[] = []

  function mountProcessSection(container: HTMLElement): void {
    if (!workProcesses.length) return
    const section = document.createElement('section')
    section.className = 'works-process-section'
    const sectionTitle = document.createElement('h2')
    sectionTitle.className = 'works-section-title'
    sectionTitle.textContent = lang === 'zh' ? '制作阶段' : 'Work Process'
    section.appendChild(sectionTitle)
    const grid = document.createElement('div')
    grid.className = 'works-process-grid'
    workProcesses.forEach(item => {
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
      openBtn.setAttribute('aria-label', lang === 'zh' ? `放大查看 ${getLocalized(item.title, 'zh')}` : `Open ${getLocalized(item.title, 'en')}`)
      openBtn.innerHTML = '<i class="fa-solid fa-expand" aria-hidden="true"></i>'
      openBtn.addEventListener('click', (event) => {
        event.stopPropagation()
        const target = processArtworks[processArtworks.length - 1] ?? processArtworks[0]
        openLightbox(target.id, processArtworks)
      })
      const body = document.createElement('div')
      body.className = 'embed-card-body'
      const textWrap = document.createElement('div')
      textWrap.className = 'embed-card-body-text'
      const titleEl = document.createElement('h3')
      titleEl.className = 'embed-card-title'
      titleEl.textContent = getLocalized(item.title, lang)
      const descEl = document.createElement('p')
      descEl.className = 'embed-card-desc'
      descEl.textContent = getLocalized(item.description, lang)
      textWrap.append(titleEl, descEl)
      body.append(textWrap, openBtn)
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
    description: lang === 'zh' ? '萌哥的3D作品。' : 'MengGe\'s 3D works.',
    canonicalPath: '/3d.html'
  })

  // Cleanup on unload
  window.addEventListener('pagehide', () => {
    processViews.forEach(view => view.destroy())
  }, { once: true })
}

async function init() {
  await initPublicContent()
  renderPage()
  registerPageRerender(renderPage)
  window.addEventListener('admin-data-changed', () => renderPage())
}
init()
