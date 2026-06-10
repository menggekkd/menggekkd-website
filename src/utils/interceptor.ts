/**
 * Global External Link Interceptor
 * Intercepts all clicks on <a> tags that point to external domains.
 */
export function setupExternalLinkInterceptor() {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    const anchor = target.closest('a')

    if (!anchor) return

    const href = anchor.getAttribute('href')
    if (!href) return

    // Allow mailto:, tel:, and empty hash links to proceed normally
    if (href.startsWith('mailto:') || href.startsWith('tel:') || href === '#') return

    try {
      // Parse the URL against current origin to resolve relative links correctly
      const url = new URL(anchor.href) // anchor.href returns fully resolved URL

      const isSameSiteHost = (host: string): boolean => {
        if (host === window.location.hostname) return true
        return host === 'menggekkd.me' || host === 'www.menggekkd.me'
      }

      if (url.hostname && !isSameSiteHost(url.hostname)) {
        e.preventDefault()
        
        const redirectUrl = `/redirect?target=${encodeURIComponent(url.toString())}`
        
        // Preserve target="_blank" behavior
        if (anchor.target === '_blank') {
          window.open(redirectUrl, '_blank', 'noopener')
        } else {
          window.location.href = redirectUrl
        }
      }
    } catch (err) {
      // If URL parsing fails, let the browser handle it natively
      console.error('Failed to parse intercepted URL', err)
    }
  })
}
