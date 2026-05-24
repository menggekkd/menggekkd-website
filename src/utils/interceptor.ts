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

      // Check if it's an external domain — allow subdomains of the same root domain
      const isSameRootDomain = (host: string): boolean => {
        const currentRoot = window.location.hostname.split('.').slice(-2).join('.')
        const targetRoot = host.split('.').slice(-2).join('.')
        return currentRoot === targetRoot
      }

      if (url.hostname && !isSameRootDomain(url.hostname)) {
        e.preventDefault()
        
        const redirectUrl = `/redirect.html?target=${encodeURIComponent(url.toString())}`
        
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
