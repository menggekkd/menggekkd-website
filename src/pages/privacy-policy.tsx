// Privacy policy page entry point.
import '../style.css'
import '../styles/document.css'

import type { ReactElement } from 'react'
import { DocumentPageIsland } from '../site/components/DocumentPageIsland.tsx'
import { mountFooter } from '../site/components/Footer.ts'
import { mountHeader } from '../site/components/Header.ts'
import templateMarkdown from '../content/documents/privacy-policy.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { mountPublicPage } from '../site/runtime/mountPublicPage.tsx'
import { useLang } from '../site/runtime/useLang.ts'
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
  void lang

  return <DocumentPageIsland data={templateDocument} />
}

const app = document.getElementById('app')
if (app) {
  app.className = 'doc-page'
}
mountPublicPage(<PrivacyPolicyPage />)
