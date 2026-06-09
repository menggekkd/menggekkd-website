import { type ReactElement, useEffect, useState } from 'react'
import { fetchDocFolders, getPublicDocuments, type DocFolder, type PublicDocument } from '../../shared/content/publicContent.ts'
import { KNOWN_SECTIONS, type DocsRoute } from '../routing.ts'
import { HomePage } from './HomePage.tsx'
import { SearchPage } from './SearchPage.tsx'
import { SectionPage } from './SectionPage.tsx'

export interface DocsAppProps {
  route: Exclude<DocsRoute, { kind: 'document' }>
  searchParams: URLSearchParams
}

export function DocsApp({ route, searchParams }: DocsAppProps): ReactElement | null {
  const [, setRenderVersion] = useState(0)
  const [folders, setFolders] = useState<DocFolder[]>([])

  useEffect(() => {
    const rerender = (): void => setRenderVersion(version => version + 1)
    window.addEventListener('language-changed', rerender)
    return () => window.removeEventListener('language-changed', rerender)
  }, [])

  useEffect(() => {
    if (route.kind !== 'section') {
      setFolders([])
      return
    }

    let cancelled = false
    fetchDocFolders(route.section).then(nextFolders => {
      if (!cancelled) setFolders(nextFolders)
    })

    return () => {
      cancelled = true
    }
  }, [route])

  const publicDocs = getPublicDocuments().filter(isPublicDocument)

  if (route.kind === 'home') {
    return <HomePage publicDocs={publicDocs} sections={KNOWN_SECTIONS} />
  }

  if (route.kind === 'search') {
    return (
      <SearchPage
        publicDocs={publicDocs}
        query={searchParams.get('q') || ''}
        filterSection={searchParams.get('section') || ''}
        sections={KNOWN_SECTIONS}
      />
    )
  }

  return (
    <SectionPage
      section={route.section}
      docs={publicDocs.filter(doc => doc.section === route.section)}
      folders={folders}
    />
  )
}

function isPublicDocument(doc: PublicDocument): boolean {
  return doc.visibility === 'public'
}
