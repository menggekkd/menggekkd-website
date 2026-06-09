/**
 * 3D Works page.
 */
import '../style.css'

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import { openLightbox } from '../components/Lightbox.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { WorkProcessView, type IProcessLayer } from '../components/WorkProcessView.ts'
import type { Artwork } from '../data/artworks.ts'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { embeds as builtInEmbeds } from '../data/embeds.ts'
import { getLocalized, type LocalizedString } from '../data/i18n.ts'
import { workProcesses as builtInWorkProcesses } from '../data/work-process.ts'
import { getMergedArtworks, getMergedEmbeds, getMergedWorkProcesses, initPublicContent } from '../shared/content/publicContent.ts'
import { mountPublicPage } from '../site/react/mountPublicPage.tsx'
import { SeoEffect } from '../site/react/seo.tsx'
import { useLang } from '../site/react/useLang.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function ThreeDPage(): ReactElement {
  const lang = useLang()
  const [contentVersion, setContentVersion] = useState(0)
  const artworks = useMemo(() => getMergedArtworks(builtInArtworks), [contentVersion])
  const embeds = useMemo(() => getMergedEmbeds(builtInEmbeds), [contentVersion])
  const workProcesses = useMemo(() => getMergedWorkProcesses(builtInWorkProcesses), [contentVersion])
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reloadContent = async () => {
      await initPublicContent()
      setContentVersion(version => version + 1)
    }
    window.addEventListener('admin-data-changed', reloadContent)

    return () => window.removeEventListener('admin-data-changed', reloadContent)
  }, [])

  useEffect(() => {
    const content = contentRef.current
    if (!content) return undefined

    const processViews: WorkProcessView[] = []
    content.innerHTML = ''

    const threeDWorks = artworks.filter(artwork => artwork.category === '3d')
    let cleanupMasonryGallery = () => {}
    if (threeDWorks.length > 0) {
      cleanupMasonryGallery = mountMasonryGallery(content, threeDWorks, { title: lang === 'zh' ? '静态渲染' : 'Static Renders' })
    }

    appendDivider(content)
    mountProcessSection(content, workProcesses, lang, processViews)
    appendDivider(content)

    const sketchfabEmbeds = embeds.filter(embed => embed.type === 'sketchfab')
    let cleanupEmbedsGrid = () => {}
    if (sketchfabEmbeds.length > 0) {
      cleanupEmbedsGrid = mountEmbedsGrid(content, sketchfabEmbeds, { title: lang === 'zh' ? '互动模型' : 'Interactive Models' })
    }

    return () => {
      cleanupMasonryGallery()
      cleanupEmbedsGrid()
      processViews.forEach(view => view.destroy())
      content.innerHTML = ''
    }
  }, [artworks, embeds, workProcesses, lang])

  return (
    <div className="works-container">
      <SeoEffect
        title={lang === 'zh' ? '3D 作品' : '3D Works'}
        description={lang === 'zh' ? '萌哥的3D作品。' : 'MengGe\'s 3D works.'}
        canonicalPath="/3d.html"
      />
      <section className="works-header">
        <h1 className="works-title">{lang === 'zh' ? '3D 作品' : '3D Works'}</h1>
        <p className="works-desc">{lang === 'zh' ? '这里是萌哥的3D作品。' : 'Here are MengGe’s 3D works.'}</p>
        <div className="works-actions">
          <a className="btn-icon-label works-action-btn" href="/">
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>{lang === 'zh' ? '返回主页' : 'Back to Home'}</span>
          </a>
          <a className="btn-icon-label works-action-btn" href="/portfolio.html">
            <i className="fa-solid fa-photo-film" aria-hidden="true" />
            <span>{lang === 'zh' ? '返回作品集' : 'Back to Portfolio'}</span>
          </a>
        </div>
      </section>

      <div className="page-divider works-divider" />

      <p className="works-creative-statement">
        {lang === 'zh' ? (
          <>
            所有作品均属于萌哥坑坑哒所有。
            <br />
            严禁转载至其他平台或用于NFT、AI训练等任何侵权用途！
          </>
        ) : (
          <>
            All works are copyrighted by 萌哥坑坑哒（MengGe_KKD）.
            <br />
            Reposting to other platforms or using them for NFTs, AI training, or any other infringing purposes is strictly prohibited!
          </>
        )}
      </p>

      <div className="works-content" ref={contentRef} />
    </div>
  )
}

function appendDivider(container: HTMLElement): void {
  const divider = document.createElement('hr')
  divider.className = 'works-divider works-divider--section'
  container.appendChild(divider)
}

function mountProcessSection(
  container: HTMLElement,
  workProcesses: ReturnType<typeof getMergedWorkProcesses>,
  lang: 'en' | 'zh',
  processViews: WorkProcessView[],
): void {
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
      onLayerClick: layer => {
        const target = processArtworks.find(artwork => artwork.url === layer.imageUrl) ?? processArtworks[0]
        openLightbox(target.id, processArtworks)
      },
    })
    processViews.push(view)

    const openButton = document.createElement('button')
    openButton.className = 'works-process-open-link'
    openButton.type = 'button'
    openButton.setAttribute('aria-label', lang === 'zh' ? `放大查看 ${getLocalized(item.title, 'zh')}` : `Open ${getLocalized(item.title, 'en')}`)
    openButton.innerHTML = '<i class="fa-solid fa-expand" aria-hidden="true"></i>'
    openButton.addEventListener('click', event => {
      event.stopPropagation()
      const target = processArtworks[processArtworks.length - 1] ?? processArtworks[0]
      openLightbox(target.id, processArtworks)
    })

    const body = document.createElement('div')
    body.className = 'embed-card-body'

    const textWrap = document.createElement('div')
    textWrap.className = 'embed-card-body-text'

    const title = document.createElement('h3')
    title.className = 'embed-card-title'
    title.textContent = getLocalized(item.title, lang)

    const description = document.createElement('p')
    description.className = 'embed-card-desc'
    description.textContent = getLocalized(item.description, lang)

    textWrap.append(title, description)
    body.append(textWrap, openButton)
    card.append(host, body)
    grid.appendChild(card)
  })

  section.appendChild(grid)
  container.appendChild(section)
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
        zh: `${titleZh} - ${labelZh}`,
      },
      description: { en: '', zh: '' },
      date: '2026-01-01',
      category: '3d',
      aspectRatio: 16 / 9,
      featured: false,
    }
  })
}

async function init(): Promise<void> {
  await initPublicContent()
  const app = document.getElementById('app')
  app?.classList.add('works-page')
  mountPublicPage(<ThreeDPage />)
}

init()
