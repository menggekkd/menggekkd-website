import { type ReactElement, useEffect, useState } from 'react'
import { getLang, setLang, type Lang } from '../../data/i18n.ts'
import { DocumentPageIsland } from '../../site/components/DocumentPageIsland.tsx'
import { usePublicContentVersion } from '../../site/runtime/usePublicContentVersion.ts'
import {
  fetchDocFolders,
  fetchPublicDocument,
  getPublicDocument,
  getPublicDocuments,
  publicDocumentToIDocumentData,
  type DocFolder,
  type PublicDocument,
} from '../../shared/content/publicContent.ts'
import { buildDocsDocumentHref, KNOWN_SECTIONS, type DocsRoute } from '../routing.ts'
import { t } from '../i18n.ts'
import { HomePage } from './HomePage.tsx'
import { SearchPage } from './SearchPage.tsx'
import { SectionPage } from './SectionPage.tsx'

export interface DocsAppProps {
  route: DocsRoute
  searchParams: URLSearchParams
}

type DocumentRoute = Extract<DocsRoute, { kind: 'document' }>

type DocumentRouteState =
  | { status: 'idle' | 'loading' | 'not-found' }
  | { status: 'ready'; document: PublicDocument }

export function DocsApp({ route, searchParams }: DocsAppProps): ReactElement | null {
  const contentVersion = usePublicContentVersion()
  const [, setRenderVersion] = useState(0)
  const [folders, setFolders] = useState<DocFolder[]>([])
  const [documentState, setDocumentState] = useState<DocumentRouteState>({ status: 'idle' })

  useEffect(() => {
    const rerender = (event: Event): void => {
      const lang = (event as CustomEvent<{ lang?: Lang }>).detail?.lang
      if (lang) setLang(lang)
      setRenderVersion(version => version + 1)
    }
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

  useEffect(() => {
    if (route.kind !== 'document') {
      setDocumentState({ status: 'idle' })
      return
    }

    let cancelled = false
    setDocumentState({ status: 'loading' })

    findDocument(route).then(document => {
      if (cancelled) return
      setDocumentState(document ? { status: 'ready', document } : { status: 'not-found' })
    })

    return () => {
      cancelled = true
    }
  }, [route])

  const publicDocs = getPublicDocuments().filter(isPublicDocument)
  void contentVersion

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

  if (route.kind === 'document') {
    return <DocumentRoutePage route={route} state={documentState} />
  }

  return (
    <SectionPage
      section={route.section}
      docs={publicDocs.filter(doc => doc.section === route.section)}
      folders={folders}
    />
  )
}

function DocumentRoutePage({
  route,
  state,
}: {
  route: DocumentRoute
  state: DocumentRouteState
}): ReactElement {
  if (state.status === 'loading' || state.status === 'idle') {
    return (
      <div className="docs-state">
        <i className="fa-solid fa-spinner fa-spin" />
      </div>
    )
  }

  if (state.status === 'not-found') {
    return (
      <div className="docs-state">
        <i className="fa-solid fa-file-circle-xmark" />
        <h2>Not found</h2>
        <p>&quot;{route.slug}&quot; {t('error.notFound')}</p>
        <a href="/docs" style={{ color: 'var(--color-accent)' }}>{t('error.back')}</a>
      </div>
    )
  }

  if (state.status === 'ready') {
    const data = publicDocumentToIDocumentData(state.document, getLang())
    const canonicalPath = buildDocsDocumentHref(route.section || state.document.section || 'docs', route.slug)

    return (
      <DocumentPageIsland
        data={{
          ...data,
          seo: data.seo
            ? { ...data.seo, canonicalPath }
            : data.seo,
        }}
        canonicalPath={canonicalPath}
        section={route.section || state.document.section || ''}
      />
    )
  }

  return (
    <div className="docs-state">
      <i className="fa-solid fa-spinner fa-spin" />
    </div>
  )
}

async function findDocument(route: DocumentRoute): Promise<PublicDocument | undefined> {
  let document = getPublicDocument(route.slug)
  if (document && matchesDocumentRoute(document, route)) {
    return document
  }

  if (route.section) {
    document = getPublicDocuments().find(candidate => (
      matchesDocumentRoute(candidate, route)
    ))
    if (document) return document
  }

  document = await fetchPublicDocument(route.slug) || undefined
  if (document && matchesDocumentRoute(document, route)) {
    return document
  }

  return undefined
}

function matchesDocumentRoute(document: PublicDocument, route: DocumentRoute): boolean {
  if (document.slug !== route.slug) return false
  return !route.section || document.section === route.section
}

function isPublicDocument(doc: PublicDocument): boolean {
  return doc.visibility === 'public'
}
