import type { ReactElement } from 'react'
import { sectionIcon, sectionLabel } from './helpers.tsx'
import { SECTIONS, type Section } from './types.ts'

interface SectionTabsProps {
  currentSection: Section
  onSwitchSection: (section: Section) => void
}

export function SectionTabs({ currentSection, onSwitchSection }: SectionTabsProps): ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 12 }} id="dm-section-list">
      {SECTIONS.map(section => (
        <button
          className={`admin-im-folder-item${section === currentSection ? ' active' : ''}`}
          data-section={section}
          key={section}
          type="button"
          style={{ justifyContent: 'flex-start', gap: 8, padding: '6px 10px' }}
          onClick={() => onSwitchSection(section)}
        >
          <span><i className={sectionIcon(section)} /></span><span>{sectionLabel(section)}</span>
        </button>
      ))}
    </div>
  )
}
