/**
 * Portfolio page.
 */
import '../style.css'

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { mountCarousel } from '../components/Carousel.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { embeds as builtInEmbeds } from '../data/embeds.ts'
import { getMergedArtworks, getMergedEmbeds, initPublicContent } from '../shared/content/publicContent.ts'
import { mountPublicPage } from '../site/react/mountPublicPage.tsx'
import { SeoEffect } from '../site/react/seo.tsx'
import { useLang } from '../site/react/useLang.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

const workButtons = [
  { labelZh: '插画', labelEn: 'Illustrations', icon: 'fa-solid fa-paintbrush', href: '/works/illustrations' },
  { labelZh: '3D作品', labelEn: '3D Works', icon: 'fa-solid fa-cube', href: '/works/3d' },
  { labelZh: '视频&动画', labelEn: 'Videos & Animation', icon: 'fa-solid fa-play', href: '/works/videos' },
]

function PortfolioPage(): ReactElement {
  const lang = useLang()
  const [contentVersion, setContentVersion] = useState(0)
  const artworks = useMemo(() => getMergedArtworks(builtInArtworks), [contentVersion])
  const embeds = useMemo(() => getMergedEmbeds(builtInEmbeds), [contentVersion])
  const dynamicSectionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reloadContent = async () => {
      await initPublicContent()
      setContentVersion(version => version + 1)
    }
    window.addEventListener('admin-data-changed', reloadContent)

    return () => window.removeEventListener('admin-data-changed', reloadContent)
  }, [])

  useEffect(() => {
    const dynamicSections = dynamicSectionsRef.current
    if (!dynamicSections) return
    dynamicSections.innerHTML = ''

    const cleanupCarousel = mountCarousel(dynamicSections, artworks, artworks, {
      title: lang === 'zh' ? '精选作品' : 'Featured',
      autoplay: true,
      autoplayInterval: 5000,
    })
    dynamicSections.appendChild(createDivider('portfolio-divider'))
    const cleanupMasonryGallery = mountMasonryGallery(dynamicSections, artworks, { title: lang === 'zh' ? '全部作品' : 'All Works' })
    dynamicSections.appendChild(createDivider('portfolio-divider'))
    const cleanupEmbedsGrid = mountEmbedsGrid(dynamicSections, embeds, { title: lang === 'zh' ? '视频与 3D 展示' : 'Videos & 3D Embeds' })

    return () => {
      cleanupCarousel()
      cleanupMasonryGallery()
      cleanupEmbedsGrid()
      dynamicSections.innerHTML = ''
    }
  }, [artworks, embeds, lang])

  return (
    <div className="portfolio-container">
      <SeoEffect
        title={lang === 'zh' ? '作品集' : 'Portfolio'}
        description={lang === 'zh' ? '萌哥的插画、3D 模型与创作内容。' : 'MengGe\'s Illustrations, 3D Models & Creative Works.'}
        canonicalPath="/portfolio.html"
      />
      <section className="works-header">
        <h1 className="works-title">{lang === 'zh' ? '作品集' : 'Portfolio'}</h1>
        <p className="works-desc">
          {lang === 'zh' ? '插画、3D 模型与创作内容' : 'Illustrations, 3D Models & Creative Works'}
        </p>
        <div className="works-actions">
          <a className="btn-icon-label works-action-btn" href="/">
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>{lang === 'zh' ? '返回主页' : 'Back to Home'}</span>
          </a>
          <a className="btn-icon-label works-action-btn" href="/about.html">
            <i className="icon-menggekkd-logo" aria-hidden="true" />
            <span>{lang === 'zh' ? '关于萌哥' : 'About MengGe'}</span>
          </a>
        </div>
        <div className="works-actions" style={{ marginTop: 'var(--space-4)' }}>
          {workButtons.map(button => (
            <a className="btn-icon-label works-action-btn" href={button.href} key={button.href}>
              <i className={button.icon} aria-hidden="true" />
              <span>{lang === 'zh' ? button.labelZh : button.labelEn}</span>
            </a>
          ))}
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

      <div ref={dynamicSectionsRef} />
    </div>
  )
}

function createDivider(className: string): HTMLElement {
  const divider = document.createElement('div')
  divider.className = `page-divider ${className}`
  return divider
}

async function init(): Promise<void> {
  await initPublicContent()
  const app = document.getElementById('app')
  app?.classList.add('portfolio-page')
  mountPublicPage(<PortfolioPage />)
}

init()
