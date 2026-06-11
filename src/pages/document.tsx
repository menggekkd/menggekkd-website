// Document page entry point - supports built-in template + admin-created documents.
import '../style.css'
import '../styles/document.css'

import { useEffect, useState, type ReactElement } from 'react'
import { DocumentPageIsland } from '../site/components/DocumentPageIsland.tsx'
import { mountFooter } from '../site/components/Footer.ts'
import { mountHeader } from '../site/components/Header.ts'
import templateMarkdown from '../content/documents/document-template.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import type { Lang } from '../data/i18n.ts'
import { mountPublicPage } from '../site/runtime/mountPublicPage.tsx'
import { useLang } from '../site/runtime/useLang.ts'
import { usePublicContentVersion } from '../site/runtime/usePublicContentVersion.ts'
import {
  fetchPublicDocument,
  getPublicDocument,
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
  const contentVersion = usePublicContentVersion()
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

  if (source.kind === 'loading') return <div />

  return <DocumentPageIsland data={getDocumentData(source, lang)} />
}

function getDocumentData(source: Exclude<DocumentSource, { kind: 'loading' }>, lang: Lang) {
  if (source.kind === 'public') {
    return publicDocumentToIDocumentData(source.publicDoc, lang)
  }

  return templateDocument
}

function init(): void {
  const app = document.getElementById('app')
  if (app) {
    app.className = 'doc-page'
  }

  mountPublicPage(<DocumentPage />)
}

init()
