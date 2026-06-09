/**
 * About page.
 */
import '../style.css'
import '../styles/pages.css'

import { useEffect, useMemo, useRef, useState, type ReactElement, type SyntheticEvent } from 'react'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import platformsBg from '../assets/ui/background/BG_WarmthFromMiku.webp'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { getLocalized, type Lang, type LocalizedString } from '../data/i18n.ts'
import { heroSocialLinks, publishingPlatforms, skillTags, software2D, software3D, softwareOther, type TagItem } from '../data/skills.ts'
import { getMergedArtworks, initPublicContent } from '../shared/content/publicContent.ts'
import { mountPublicPage } from '../site/react/mountPublicPage.tsx'
import { SeoEffect } from '../site/react/seo.tsx'
import { useLang } from '../site/react/useLang.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { getPlatformIcon } from '../utils/platform.ts'

const avatarSrc = new URL('../assets/icons/profile/PFP_MengGeKKD.webp', import.meta.url).href

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function AboutPage(): ReactElement {
  const lang = useLang()
  const [contentVersion, setContentVersion] = useState(0)
  const artworks = useMemo(() => getMergedArtworks(builtInArtworks), [contentVersion])
  const featuredWorks = useMemo(() => {
    const featured = artworks.filter(artwork => artwork.featured)
    return featured.length ? featured : artworks.slice(0, 6)
  }, [artworks])
  const featuredRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reloadContent = async () => {
      await initPublicContent()
      setContentVersion(version => version + 1)
    }
    window.addEventListener('admin-data-changed', reloadContent)

    return () => window.removeEventListener('admin-data-changed', reloadContent)
  }, [])

  useEffect(() => {
    const featured = featuredRef.current
    if (!featured) return
    featured.innerHTML = ''
    const cleanup = mountMasonryGallery(featured, featuredWorks, { title: lang === 'zh' ? '精选作品' : 'Featured Works' })

    return cleanup
  }, [featuredWorks, lang])

  const paragraphs = lang === 'zh'
    ? [
        '萌哥只是个普通的画师、3D建模人。',
        '你可以叫我萌哥。',
        '对游戏有着浓厚的兴趣，爱好画画和3D建模，无畏折腾。',
        '除了画画，我也会学习一些新事物，例如游戏引擎和一些小工具。（比如这个网站）',
      ]
    : [
        'MengGe_KKD (萌哥坑坑哒) is a 2D and 3D Artist from China.',
        'You can call me MengGe.',
        'I have a strong interest in games and enjoy drawing, 3D modeling, and trying new things.',
        'Besides drawing, I also enjoy learning new things, such as game engines and small tools. (Like this website)',
      ]

  return (
    <>
      <SeoEffect
        title={lang === 'zh' ? '关于萌哥' : 'About MengGe'}
        description={lang === 'zh' ? '关于萌哥 —— 只是个插画师、3D 建模师与视频作者。' : 'About MengGe — Illustrator, 3D Modeler & Video Creator.'}
        canonicalPath="/about.html"
        type="profile"
      />
      <div className="about-shell">
        <div className="about-intro">
          <div className="about-hero">
            <Avatar />
            <div className="about-hero-text">
              <p className="page-eyebrow">{lang === 'zh' ? '关于萌哥' : 'About MengGe'}</p>
              <h1 className="page-title">
                {lang === 'zh' ? '嗨，我是 萌哥坑坑哒！' : "Hi, I'm MengGe_KKD! "}
                <span style={{ whiteSpace: 'nowrap' }}>(・ω・)ノ</span>
              </h1>
            </div>
          </div>

          <Divider />

          <div className="about-bio">
            {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>

          <TagGroup
            label={lang === 'zh' ? '技能' : 'SKILLS'}
            modifier="skill"
            tags={skillTags[lang]}
            lang={lang}
          />
          <TagGroup
            label={lang === 'zh' ? '2D 软件' : '2D SOFTWARE'}
            modifier="software"
            tags={software2D}
            lang={lang}
          />
          <TagGroup
            label={lang === 'zh' ? '3D 软件' : '3D SOFTWARE'}
            modifier="software"
            tags={software3D}
            lang={lang}
          />
          <TagGroup
            label={lang === 'zh' ? '其他工具' : 'OTHER TOOLS'}
            modifier="software"
            tags={softwareOther}
            lang={lang}
          />

          <div className="about-social-icons">
            {heroSocialLinks.map(({ label, href }) => (
              <a
                aria-label={label}
                className="btn-icon-only social-link-btn"
                href={href}
                key={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <i className={getPlatformIcon(href)} aria-hidden="true" />
              </a>
            ))}
          </div>

          <div className="page-cta-group">
            <a className="btn-primary page-cta-primary" href="/portfolio.html">
              <i className="fa-solid fa-photo-film" aria-hidden="true" /> {lang === 'zh' ? '看看我的作品' : 'View My Works'}
            </a>
            <a className="btn-ghost page-cta-ghost" href="/contact.html">
              <i className="fa-solid fa-envelope" aria-hidden="true" /> {lang === 'zh' ? '和我聊天' : 'Contact Me'}
            </a>
          </div>
        </div>

        <Divider className="about-wide-divider" />
        <div ref={featuredRef} />
      </div>

      <section className="about-platforms-section" style={{ backgroundImage: `url(${platformsBg})` }}>
        <div className="about-platforms-inner">
          <h2 className="about-platforms-title">{lang === 'zh' ? '我在哪里发布作品？' : 'Where do I post my work?'}</h2>
          <p className="about-platforms-desc">
            {lang === 'zh'
              ? '我的作品发布在多个平台。欢迎你的关注。(^ ^)'
              : 'My work is spread across multiple platforms. Welcome to follow me. (^ ^)'}
          </p>
          <div className="about-platform-links">
            {publishingPlatforms[lang].map(({ label, href }) => (
              <a
                className="btn-icon-label about-platform-link-btn"
                href={href}
                key={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <i className={getPlatformIcon(href)} aria-hidden="true" />
                <span>{label}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

function Avatar(): ReactElement {
  function handleError(event: SyntheticEvent<HTMLImageElement>): void {
    const avatarImg = event.currentTarget
    const avatarFallback = avatarImg.parentElement?.querySelector<HTMLElement>('.about-avatar-fallback')
    avatarImg.style.display = 'none'
    if (avatarFallback) {
      avatarFallback.style.display = 'flex'
    }
  }

  return (
    <div className="about-avatar-wrap">
      <img
        alt="MengGeKKD avatar"
        className="about-avatar about-avatar-img"
        loading="lazy"
        onError={handleError}
        src={avatarSrc}
      />
      <div className="about-avatar-fallback">
        <i className="fa-solid fa-user" aria-hidden="true" />
      </div>
    </div>
  )
}

interface DividerProps {
  className?: string
}

function Divider({ className }: DividerProps): ReactElement {
  return <div className={`page-divider${className ? ` ${className}` : ''}`} />
}

interface TagGroupProps {
  label: string
  modifier: 'skill' | 'software'
  tags: TagItem[]
  lang: Lang
}

function TagGroup({ label, modifier, tags, lang }: TagGroupProps): ReactElement {
  return (
    <div className={`about-tag-group about-tag-group--${modifier}`}>
      <p className="about-tag-group-label">{label}</p>
      <div className="about-tags">
        {tags.map(item => (
          <Tag item={item} key={`${item.label}-${item.href ? getLocalized(item.href, lang) : ''}`} lang={lang} modifier={modifier} />
        ))}
      </div>
    </div>
  )
}

interface TagProps {
  item: TagItem
  lang: Lang
  modifier: 'skill' | 'software'
}

function Tag({ item, lang, modifier }: TagProps): ReactElement {
  const href = item.href ? resolveHref(item.href, lang) : ''
  const className = `about-tag about-tag--${modifier}${href ? ' about-tag--link' : ''}`
  const content = (
    <>
      {item.image ? <img alt="" aria-hidden="true" className="about-tag-img" loading="lazy" src={item.image} /> : null}
      {!item.image && item.icon ? <i className={item.icon} aria-hidden="true" /> : null}
      <span className="about-tag-text">{item.label}</span>
    </>
  )

  if (href) {
    return (
      <a className={className} href={href} rel="noopener noreferrer" target="_blank">
        {content}
      </a>
    )
  }

  return <span className={className}>{content}</span>
}

function resolveHref(href: LocalizedString, lang: Lang): string {
  return getLocalized(href, lang)
}

async function init(): Promise<void> {
  await initPublicContent()
  const app = document.getElementById('app')
  if (app) {
    app.className = 'about-page'
  }
  mountPublicPage(<AboutPage />)
}

init()
