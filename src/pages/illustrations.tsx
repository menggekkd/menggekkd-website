/**
 * Illustrations page.
 */
import '../style.css'

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { getMergedArtworks, initPublicContent } from '../shared/content/publicContent.ts'
import { mountPublicPage } from '../site/react/mountPublicPage.tsx'
import { SeoEffect } from '../site/react/seo.tsx'
import { useLang } from '../site/react/useLang.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function IllustrationsPage(): ReactElement {
  const lang = useLang()
  const [contentVersion, setContentVersion] = useState(0)
  const artworks = useMemo(() => getMergedArtworks(builtInArtworks), [contentVersion])
  const illustrationWorks = useMemo(
    () => artworks.filter(artwork => artwork.category === 'illustrations'),
    [artworks],
  )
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
    if (!content) return
    content.innerHTML = ''
    const cleanup = mountMasonryGallery(content, illustrationWorks, { title: '' })

    return cleanup
  }, [illustrationWorks])

  return (
    <div className="works-container">
      <SeoEffect
        title={lang === 'zh' ? '插画作品' : 'Illustrations'}
        description={lang === 'zh' ? '萌哥的插画作品。' : 'MengGe\'s illustrations.'}
        canonicalPath="/illustrations.html"
      />
      <section className="works-header">
        <h1 className="works-title">{lang === 'zh' ? '插画作品' : 'Illustrations'}</h1>
        <p className="works-desc">
          {lang === 'zh' ? '这里是萌哥的插画作品。' : 'Here are MengGe’s illustrations.'}
        </p>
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

async function init(): Promise<void> {
  await initPublicContent()
  const app = document.getElementById('app')
  app?.classList.add('works-page')
  mountPublicPage(<IllustrationsPage />)
}

init()
