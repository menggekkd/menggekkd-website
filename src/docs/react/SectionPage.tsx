import type { ReactElement } from 'react'
import { EmptyState, getSectionSubtitle, getUnitForSection, SectionFooter, SectionHeader } from './section-page/pageChrome.tsx'
import { BlogSection, DocsSection, LabSection, ProjectsSection, WikiSection } from './section-page/sections.tsx'
import type { SectionPageProps } from './section-page/types.ts'

export type { SectionPageProps } from './section-page/types.ts'

export function SectionPage({ section, docs, folders }: SectionPageProps): ReactElement {
  if (docs.length === 0) {
    return (
      <div className="doc-portal">
        <SectionHeader section={section} subtitle={`${getSectionSubtitle(section)} · 0 ${getUnitForSection(section, 0)}`} />
        <EmptyState section={section} />
        <SectionFooter section={section} />
      </div>
    )
  }

  if (section === 'blog') return <BlogSection docs={docs} folders={folders} section={section} />
  if (section === 'wiki') return <WikiSection docs={docs} folders={folders} section={section} />
  if (section === 'lab') return <LabSection docs={docs} section={section} />
  if (section === 'projects') return <ProjectsSection docs={docs} section={section} />
  return <DocsSection docs={docs} folders={folders} section={section} />
}
