import { initDocumentPage } from '../components/DocumentPage.ts'
import { getLang, setLang, type Lang } from '../data/i18n.ts'
import { fetchPublicDocument, getPublicDocument, getPublicDocuments, publicDocumentToIDocumentData, type PublicDocument } from '../shared/content/publicContent.ts'
import { t } from './i18n.ts'
import type { DocsRoute } from './routing.ts'

export interface DocumentRouteBridgeOptions {
  app: HTMLElement
  fixNavLinks: () => void
  route: Extract<DocsRoute, { kind: 'document' }>
}

export async function renderDocumentRoute({ app, fixNavLinks, route }: DocumentRouteBridgeOptions): Promise<void> {
  const { section, slug } = route
  const doc = await findDocument(section, slug)

  if (!doc) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" ${t('error.notFound')}</p><a href="https://menggekkd.me" style="color:var(--color-accent)">${t('error.back')}</a></div>`
    return
  }

  const document = doc

  function renderWithLang(lang: Lang): void {
    const data = publicDocumentToIDocumentData(document, lang)
    if (data.seo) data.seo.canonicalPath = `https://docs.menggekkd.me/${slug}`
    initDocumentPage(data, { section: section || document.section || '' })
    setTimeout(fixNavLinks, 0)
  }

  renderWithLang(getLang())

  window.addEventListener('language-changed', ((event: CustomEvent) => {
    const lang = event.detail?.lang as Lang | undefined
    if (lang) {
      setLang(lang)
      renderWithLang(lang)
    }
  }) as EventListener)
}

async function findDocument(section: string, slug: string): Promise<PublicDocument | undefined> {
  let doc = getPublicDocument(slug)
  if (!doc && section) {
    doc = getPublicDocuments().find(candidate => candidate.section === section && candidate.slug === slug)
  }
  if (!doc) {
    doc = await fetchPublicDocument(slug) || undefined
  }
  return doc
}
