import { getLang } from '../data/i18n.ts'

export interface SEOProps {
  title?: string
  description?: string
  canonicalPath?: string
  type?: 'website' | 'profile' | 'article'
  image?: string
}

const DEFAULT_TITLE = {
  en: '萌哥坑坑哒 - MengGe_KKD',
  zh: '萌哥坑坑哒 - MengGe_KKD',
}

const DEFAULT_DESC = {
  en: "MengGe_KKD's website. Illustrations, 3D Works & Creative Works.",
  zh: '萌哥坑坑哒的个人网站。插画、3D作品与创作内容。',
}

const SITE_URL = 'https://menggekkd.me'
const DEFAULT_IMAGE = '/social-preview.webp' // Located in public/

function resolveAbsoluteUrl(value: string, siteUrl = SITE_URL): string {
  try {
    return new URL(value, siteUrl).href
  } catch {
    return siteUrl
  }
}

export function updateSEO({ title, description, canonicalPath = '', type = 'website', image = DEFAULT_IMAGE }: SEOProps = {}): void {
  const lang = getLang()
  const isZh = lang === 'zh'

  const finalTitle = title ? `${title} - ${isZh ? '萌哥坑坑哒' : 'MengGe_KKD'}` : (isZh ? DEFAULT_TITLE.zh : DEFAULT_TITLE.en)
  const finalDesc = description || (isZh ? DEFAULT_DESC.zh : DEFAULT_DESC.en)
  const fullUrl = resolveAbsoluteUrl(canonicalPath || '/')
  const fullImage = resolveAbsoluteUrl(image)

  // 1. Update Title and Description
  document.title = finalTitle
  let metaDesc = document.querySelector('meta[name="description"]')
  if (!metaDesc) {
    metaDesc = document.createElement('meta')
    metaDesc.setAttribute('name', 'description')
    document.head.appendChild(metaDesc)
  }
  metaDesc.setAttribute('content', finalDesc)

  // 2. Update HTML lang
  document.documentElement.lang = isZh ? 'zh-CN' : 'en'

  // 3. Update Canonical and hreflang
  let canonical = document.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', fullUrl)

  // hreflang
  const setHreflang = (hreflang: string, urlSuffix: string) => {
    let link = document.querySelector(`link[hreflang="${hreflang}"]`)
    if (!link) {
      link = document.createElement('link')
      link.setAttribute('rel', 'alternate')
      link.setAttribute('hreflang', hreflang)
      document.head.appendChild(link)
    }
    link.setAttribute('href', `${fullUrl}${urlSuffix}`)
  }
  
  // Since we use ?lang=zh for the Chinese version (if URL parameter is used, else just SPA logic),
  // best practice for SPA without specific URL paths is to point to the base URL and let JS handle it, 
  // or append query params if supported.
  setHreflang('x-default', '')
  setHreflang('en', '')
  setHreflang('zh', '?lang=zh')

  // 4. Update Open Graph
  const setMeta = (property: string, content: string, isName = false) => {
    const attr = isName ? 'name' : 'property'
    let meta = document.querySelector(`meta[${attr}="${property}"]`)
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute(attr, property)
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', content)
  }

  setMeta('og:type', type)
  setMeta('og:title', finalTitle)
  setMeta('og:description', finalDesc)
  setMeta('og:url', fullUrl)
  setMeta('og:image', fullImage)
  setMeta('og:site_name', 'MengGe_KKD')

  // 5. Update Twitter Cards
  setMeta('twitter:card', 'summary_large_image', true)
  setMeta('twitter:title', finalTitle, true)
  setMeta('twitter:description', finalDesc, true)
  setMeta('twitter:image', fullImage, true)
  setMeta('twitter:site', '@MengGekkd', true)

  // 6. Update JSON-LD Structured Data
  let jsonLd = document.querySelector('#seo-json-ld')
  if (!jsonLd) {
    jsonLd = document.createElement('script')
    jsonLd.setAttribute('id', 'seo-json-ld')
    jsonLd.setAttribute('type', 'application/ld+json')
    document.head.appendChild(jsonLd)
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "MengGe_KKD",
    "alternateName": "萌哥坑坑哒",
    "url": SITE_URL,
    "image": fullImage,
    "jobTitle": "Illustrator & 3D Modeler",
    "sameAs": [
      "https://x.com/MengGekkd",
      "https://space.bilibili.com/110871903",
      "https://pixiv.net/users/70363431"
    ],
    "description": finalDesc
  }

  jsonLd.textContent = JSON.stringify(structuredData)
}
