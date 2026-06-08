const SAME_SITE_HOSTS = new Set([
  'menggekkd.me',
  'www.menggekkd.me',
  'admin.menggekkd.me',
  'docs.menggekkd.me',
  'api.menggekkd.me',
])

export function getSafeNavigationUrl(rawTarget: string | null, baseHref = window.location.href): string | null {
  if (!rawTarget) return null

  try {
    const url = new URL(rawTarget, baseHref)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null

    if (url.origin === new URL(baseHref).origin) {
      return `${url.pathname}${url.search}${url.hash}`
    }

    return url.href
  } catch {
    return null
  }
}

export function isSameSiteNavigationUrl(rawTarget: string | null, baseHref = window.location.href): boolean {
  if (!rawTarget) return false

  try {
    const url = new URL(rawTarget, baseHref)
    return (url.protocol === 'http:' || url.protocol === 'https:') && SAME_SITE_HOSTS.has(url.hostname)
  } catch {
    return false
  }
}
