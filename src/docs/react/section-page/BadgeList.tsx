import type { ReactElement } from 'react'
import type { SectionModelDoc } from '../../sectionModels.ts'
import { getLocalizedText } from '../../presentation.ts'

export function BadgeList({ accent = false, badges }: { accent?: boolean; badges?: SectionModelDoc['meta']['badges'] }): ReactElement | null {
  if (!badges || badges.length === 0) return null

  return (
    <span className="dp-doc-card-badges">
      {badges.map((badge, index) => (
        <span className={`dp-badge${accent ? ' dp-badge--accent' : ''}`} key={`${getLocalizedText(badge)}-${index}`}>
          {getLocalizedText(badge)}
        </span>
      ))}
    </span>
  )
}
