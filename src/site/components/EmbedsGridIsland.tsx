import { useState, type ReactElement } from 'react'
import type { EmbedItem } from '../../data/embeds.ts'
import { getLocalized } from '../../data/i18n.ts'
import { getSafeEmbedUrl } from '../../utils/embedUrl.ts'
import { getPlatformIcon } from '../../utils/platform.ts'

export interface EmbedsGridIslandProps {
  embeds: EmbedItem[]
  title?: string
}

export function getEmbedExternalUrl(embed: EmbedItem): string | null {
  if (embed.externalUrl) return embed.externalUrl

  const iframeUrl = getSafeEmbedUrl(embed.type, embed.iframeUrl)
  if (!iframeUrl) return null

  try {
    const url = new URL(iframeUrl)

    if (embed.type === 'youtube') {
      const match = url.pathname.match(/\/embed\/([^/]+)/)
      return match ? `https://www.youtube.com/watch?v=${match[1]}` : iframeUrl
    }

    if (embed.type === 'bilibili') {
      const bvid = url.searchParams.get('bvid')
      return bvid ? `https://www.bilibili.com/video/${bvid}` : iframeUrl
    }

    if (embed.type === 'sketchfab') {
      const match = url.pathname.match(/\/models\/([^/]+)\/embed/)
      return match ? `https://sketchfab.com/models/${match[1]}` : iframeUrl
    }

    return iframeUrl
  } catch {
    return null
  }
}

export function EmbedsGridIsland({ embeds, title }: EmbedsGridIslandProps): ReactElement {
  return (
    <section className="embeds-section" id="embeds">
      {title ? <h2 className="embeds-section-title">{title}</h2> : null}

      <div className="embeds-grid">
        {embeds.map(embed => (
          <EmbedCard embed={embed} key={embed.id} />
        ))}
      </div>
    </section>
  )
}

interface EmbedCardProps {
  embed: EmbedItem
}

function EmbedCard({ embed }: EmbedCardProps): ReactElement | null {
  const [isLoaded, setIsLoaded] = useState(false)
  const safeIframeUrl = getSafeEmbedUrl(embed.type, embed.iframeUrl)
  if (!safeIframeUrl) return null

  const title = getLocalized(embed.title)
  const description = embed.description ? getLocalized(embed.description) : ''
  const externalUrl = getEmbedExternalUrl(embed)

  return (
    <div className="embed-card" data-embed-type={embed.type}>
      <div
        className={`embed-frame-wrap${isLoaded ? ' is-loaded' : ''}`}
        style={{ aspectRatio: String(embed.aspectRatio) }}
      >
        <iframe
          className="embed-iframe"
          src={safeIframeUrl}
          title={title}
          loading="lazy"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          frameBorder="0"
          onLoad={() => setIsLoaded(true)}
        />
      </div>

      <div className="embed-card-body">
        <div className="embed-card-body-text">
          <h3 className="embed-card-title">{title}</h3>
          {description ? <p className="embed-card-desc">{description}</p> : null}
        </div>

        {externalUrl ? (
          <a
            className="embed-open-link"
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${title}`}
          >
            <i className={getPlatformIcon(externalUrl)} aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </div>
  )
}
