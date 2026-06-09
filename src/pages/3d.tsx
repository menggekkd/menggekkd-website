/**
 * 3D Works page.
 */
import '../style.css'

import { useEffect, useMemo, useState, type ReactElement } from 'react'
import { EmbedsGridIsland } from '../components/EmbedsGridIsland.tsx'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import { MasonryGalleryIsland } from '../components/MasonryGalleryIsland.tsx'
import { WorkProcessSectionIsland } from '../components/WorkProcessSectionIsland.tsx'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { embeds as builtInEmbeds } from '../data/embeds.ts'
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
  const threeDWorks = useMemo(() => artworks.filter(artwork => artwork.category === '3d'), [artworks])
  const sketchfabEmbeds = useMemo(() => embeds.filter(embed => embed.type === 'sketchfab'), [embeds])

  useEffect(() => {
    const reloadContent = async () => {
      await initPublicContent()
      setContentVersion(version => version + 1)
    }
    window.addEventListener('admin-data-changed', reloadContent)

    return () => window.removeEventListener('admin-data-changed', reloadContent)
  }, [])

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

      <div className="works-content">
        {threeDWorks.length > 0 ? (
          <MasonryGalleryIsland artworks={threeDWorks} title={lang === 'zh' ? '静态渲染' : 'Static Renders'} />
        ) : null}
        <hr className="works-divider works-divider--section" />
        <WorkProcessSectionIsland lang={lang} workProcesses={workProcesses} />
        <hr className="works-divider works-divider--section" />
        {sketchfabEmbeds.length > 0 ? (
          <EmbedsGridIsland embeds={sketchfabEmbeds} title={lang === 'zh' ? '互动模型' : 'Interactive Models'} />
        ) : null}
      </div>
    </div>
  )
}

async function init(): Promise<void> {
  await initPublicContent()
  const app = document.getElementById('app')
  app?.classList.add('works-page')
  mountPublicPage(<ThreeDPage />)
}

init()
