// Document page entry point
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import templateMarkdown from '../content/documents/privacy-policy.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

setupExternalLinkInterceptor()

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

initDocumentPage(templateDocument)
registerPageRerender(() => initDocumentPage(templateDocument))
