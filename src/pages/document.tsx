// Document page entry point - supports built-in template + admin-created documents.
import '../style.css'
import '../styles/document.css'

import { useEffect, useRef, useState, type ReactElement } from 'react'
import { renderDocumentPageContent } from '../components/DocumentPage.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import templateMarkdown from '../content/documents/document-template.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import type { Lang } from '../data/i18n.ts'
import { mountPublicPage } from '../site/react/mountPublicPage.tsx'
import { useLang } from '../site/react/useLang.ts'
import {
  fetchPublicDocument,
  getPublicDocument,
  initPublicContent,
  publicDocumentToIDocumentData,
  type PublicDocument,
} from '../shared/content/publicContent.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

type DocumentSource =
  | { kind: 'loading' }
  | { kind: 'public'; publicDoc: PublicDocument }
  | { kind: 'template' }

const documentSlug = new URLSearchParams(window.location.search).get('slug')
const templateDocument = parseMarkdownDocument(templateMarkdown, {
  fallbackMeta: {
    title: { en: 'Document Template', zh: '文档模板' },
    summary: { en: 'Internal document template page.', zh: '内部文档模板页面。' },
    dateLabel: { en: 'Last updated', zh: '最后更新' },
  },
})

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

function DocumentPage(): ReactElement {
  const lang = useLang()
  const documentContainerRef = useRef<HTMLDivElement>(null)
  const [contentVersion, setContentVersion] = useState(0)
  const [source, setSource] = useState<DocumentSource>(() => (
    documentSlug ? { kind: 'loading' } : { kind: 'template' }
  ))

  useEffect(() => {
    if (!documentSlug) return undefined

    let cancelled = false

    async function loadPublicDocument(): Promise<void> {
      const publicDoc = getPublicDocument(documentSlug!) || await fetchPublicDocument(documentSlug!)
      if (cancelled) return

      setSource(publicDoc ? { kind: 'public', publicDoc } : { kind: 'template' })
    }

    void loadPublicDocument()

    return () => {
      cancelled = true
    }
  }, [contentVersion])

  useEffect(() => {
    if (!documentSlug) return undefined

    let mounted = true

    const handleAdminDataChanged = () => {
      void reloadPublicContent()
    }

    async function reloadPublicContent(): Promise<void> {
      await initPublicContent()
      if (!mounted) return
      setContentVersion(version => version + 1)
    }

    window.addEventListener('admin-data-changed', handleAdminDataChanged)

    return () => {
      mounted = false
      window.removeEventListener('admin-data-changed', handleAdminDataChanged)
    }
  }, [])

  useEffect(() => {
    const container = documentContainerRef.current
    if (!container || source.kind === 'loading') return undefined

    const data = getDocumentData(source, lang)
    return renderDocumentPageContent(container, data)
  }, [source, lang])

  return <div ref={documentContainerRef} />
}

function getDocumentData(source: Exclude<DocumentSource, { kind: 'loading' }>, lang: Lang) {
  if (source.kind === 'public') {
    return publicDocumentToIDocumentData(source.publicDoc, lang)
  }

  return templateDocument
}

async function init(): Promise<void> {
  await initPublicContent()

  const app = document.getElementById('app')
  if (app) {
    app.className = 'doc-page'
  }

  mountPublicPage(<DocumentPage />)
}

init()
