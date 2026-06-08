// Document page entry point — supports built-in template + admin-created documents
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import templateMarkdown from '../content/documents/document-template.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

// Admin document bridge (loaded dynamically)
import { fetchAdminDocument, getAdminDocument, adminDocToIDocumentData, initDataBridge } from '../admin/data/bridge.ts'
import { getLang } from '../data/i18n.ts'

setupExternalLinkInterceptor()

async function loadDocument() {
  // Check for admin-created document via ?slug= parameter
  const params = new URLSearchParams(window.location.search)
  const slug = params.get('slug')

  if (slug) {
    const adminDoc = getAdminDocument(slug) || await fetchAdminDocument(slug)
    if (adminDoc) {
      const lang = getLang()
      const data = adminDocToIDocumentData(adminDoc, lang)
      initDocumentPage(data)
      registerPageRerender(() => {
        const currentLang = getLang()
        initDocumentPage(adminDocToIDocumentData(adminDoc, currentLang))
      })
      return
    }
  }

  // Fallback: built-in template document
  const templateDocument = parseMarkdownDocument(templateMarkdown, {
    fallbackMeta: {
      title: { en: 'Document Template', zh: '文档模板' },
      summary: { en: 'Internal document template page.', zh: '内部文档模板页面。' },
      dateLabel: { en: 'Last updated', zh: '最后更新' },
    },
  })

  initDocumentPage(templateDocument)
  registerPageRerender(() => initDocumentPage(templateDocument))
}

async function init() {
  await initDataBridge()
  await loadDocument()
}
init()
