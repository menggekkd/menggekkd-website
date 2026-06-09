// Privacy policy page entry point.
import '../style.css'
import '../styles/document.css'

import { useEffect, useRef, type ReactElement } from 'react'
import { renderDocumentPageContent } from '../components/DocumentPage.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountHeader } from '../components/Header.ts'
import templateMarkdown from '../content/documents/privacy-policy.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { mountPublicPage } from '../site/react/mountPublicPage.tsx'
import { useLang } from '../site/react/useLang.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()
mountHeader()
mountFooter()

const templateDocument = parseMarkdownDocument(templateMarkdown, {
  fallbackMeta: {
    title: {
      en: 'Privacy Policy',
      zh: '隐私政策',
    },
    summary: {
      en: 'Privacy policy for MengGe\'s website.',
      zh: '萌哥网站的隐私政策。',
    },
    dateLabel: {
      en: 'Last updated',
      zh: '最后更新',
    },
  },
  seo: {
    canonicalPath: '/privacy-policy',
    type: 'article',
  },
})

function PrivacyPolicyPage(): ReactElement {
  const lang = useLang()
  const documentContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = documentContainerRef.current
    if (!container) return undefined

    return renderDocumentPageContent(container, templateDocument)
  }, [lang])

  return <div ref={documentContainerRef} />
}

const app = document.getElementById('app')
if (app) {
  app.className = 'doc-page'
}
mountPublicPage(<PrivacyPolicyPage />)
