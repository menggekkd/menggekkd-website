// Document page entry point
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import templateMarkdown from '../content/documents/document-template.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

setupExternalLinkInterceptor()

const templateDocument = parseMarkdownDocument(templateMarkdown, {
  fallbackMeta: {
    title: {
      en: 'Document Template',
      zh: '文档模板',
    },
    summary: {
      en: 'Internal document template page.',
      zh: '内部文档模板页面。',
    },
    dateLabel: {
      en: 'Last updated',
      zh: '最后更新',
    },
  },
  seo: {
    canonicalPath: '/document',
    type: 'article',
  },
})

initDocumentPage(templateDocument)
registerPageRerender(() => initDocumentPage(templateDocument))
