import { useEffect, useMemo, useRef, type ReactElement } from 'react'
import type { Artwork } from '../data/artworks.ts'
import { getLocalized, type LocalizedString } from '../data/i18n.ts'
import type { IWorkProcess } from '../data/work-process.ts'
import { openLightbox } from './Lightbox.ts'
import { WorkProcessView, type IProcessLayer } from './WorkProcessView.ts'

export interface WorkProcessSectionIslandProps {
  lang: 'en' | 'zh'
  workProcesses: IWorkProcess[]
}

export function WorkProcessSectionIsland({ lang, workProcesses }: WorkProcessSectionIslandProps): ReactElement | null {
  if (!workProcesses.length) return null

  return (
    <section className="works-process-section">
      <h2 className="works-section-title">{lang === 'zh' ? '制作阶段' : 'Work Process'}</h2>
      <div className="works-process-grid">
        {workProcesses.map(item => (
          <WorkProcessCard item={item} key={item.id} lang={lang} />
        ))}
      </div>
    </section>
  )
}

interface WorkProcessCardProps {
  item: IWorkProcess
  lang: 'en' | 'zh'
}

function WorkProcessCard({ item, lang }: WorkProcessCardProps): ReactElement {
  const processArtworks = useMemo(() => processLayersToArtworks(item.title, item.layers), [item.layers, item.title])

  return (
    <article className="works-process-card embed-card">
      <WorkProcessHost layers={item.layers} processArtworks={processArtworks} />

      <div className="embed-card-body">
        <div className="embed-card-body-text">
          <h3 className="embed-card-title">{getLocalized(item.title, lang)}</h3>
          <p className="embed-card-desc">{getLocalized(item.description, lang)}</p>
        </div>

        <button
          className="works-process-open-link"
          type="button"
          aria-label={lang === 'zh' ? `放大查看 ${getLocalized(item.title, 'zh')}` : `Open ${getLocalized(item.title, 'en')}`}
          onClick={event => {
            event.stopPropagation()
            const target = processArtworks[processArtworks.length - 1] ?? processArtworks[0]
            openLightbox(target.id, processArtworks)
          }}
        >
          <i className="fa-solid fa-expand" aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

interface WorkProcessHostProps {
  layers: IProcessLayer[]
  processArtworks: Artwork[]
}

function WorkProcessHost({ layers, processArtworks }: WorkProcessHostProps): ReactElement {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined

    const view = new WorkProcessView({
      container: host,
      layers,
      onLayerClick: layer => {
        const target = processArtworks.find(artwork => artwork.url === layer.imageUrl) ?? processArtworks[0]
        openLightbox(target.id, processArtworks)
      },
    })

    return () => view.destroy()
  }, [layers, processArtworks])

  return <div className="works-process-host" ref={hostRef} />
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
