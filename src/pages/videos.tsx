/**
 * Videos page.
 */
import '../style.css'

import { useMemo, type ReactElement } from 'react'
import { EmbedsGridIsland } from '../site/components/EmbedsGridIsland.tsx'
import { mountFooter } from '../site/components/Footer.ts'
import { mountHeader } from '../site/components/Header.ts'
import { embeds as builtInEmbeds } from '../data/embeds.ts'
import { getMergedEmbeds } from '../shared/content/publicContent.ts'
import { mountPublicPage } from '../site/runtime/mountPublicPage.tsx'
import { SeoEffect } from '../site/runtime/seo.tsx'
import { useLang } from '../site/runtime/useLang.ts'
import { usePublicContentVersion } from '../site/runtime/usePublicContentVersion.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function VideosPage(): ReactElement {
  const lang = useLang()
  const contentVersion = usePublicContentVersion()
  const embeds = useMemo(() => getMergedEmbeds(builtInEmbeds), [contentVersion])
  const videoEmbeds = useMemo(
    () => embeds.filter(embed => lang === 'zh' ? embed.type === 'bilibili' : embed.type === 'youtube'),
    [embeds, lang],
  )

  return (
    <div className="works-container">
      <SeoEffect
        title={lang === 'zh' ? '视频&动画' : 'Videos & Animation'}
        description={lang === 'zh' ? '萌哥制作的视频和动画。' : 'Videos and animations made by MengGe.'}
        canonicalPath="/works/videos"
      />
      <section className="works-header">
        <h1 className="works-title">{lang === 'zh' ? '视频动画' : 'Videos & Animation'}</h1>
        <p className="works-desc">
          {lang === 'zh' ? '这里是萌哥制作的视频。' : 'Here are the videos made by MengGe.'}
        </p>
        <div className="works-actions">
          <a className="btn-icon-label works-action-btn" href="/">
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>{lang === 'zh' ? '返回主页' : 'Back to Home'}</span>
          </a>
          <a className="btn-icon-label works-action-btn" href="/portfolio">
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
        {videoEmbeds.length > 0 ? <EmbedsGridIsland embeds={videoEmbeds} title="" /> : null}
      </div>
    </div>
  )
}

function init(): void {
  const app = document.getElementById('app')
  app?.classList.add('works-page')
  mountPublicPage(<VideosPage />)
}

init()
