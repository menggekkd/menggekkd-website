import { backToTopConfig } from '../data/back-to-top.ts'

export class BackToTop {
  private el: HTMLElement
  private isVisible: boolean = false

  constructor() {
    this.el = this.build()
    document.body.appendChild(this.el)

    // Bind scroll handler
    this.checkScroll = this.checkScroll.bind(this)
    window.addEventListener('scroll', this.checkScroll, { passive: true })
    
    // Initial check
    this.checkScroll()
  }

  private build(): HTMLElement {
    const btn = document.createElement('button')
    btn.className = 'back-to-top-btn'
    btn.setAttribute('aria-label', 'Back to top')
    btn.style.zIndex = backToTopConfig.zIndex.toString()
    
    const icon = document.createElement('i')
    icon.className = backToTopConfig.iconClass
    icon.setAttribute('aria-hidden', 'true')
    
    btn.appendChild(icon)

    // Smooth scroll to top on click
    btn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      })
    })

    return btn
  }

  private checkScroll(): void {
    const shouldBeVisible = window.scrollY > backToTopConfig.scrollThreshold
    
    if (shouldBeVisible && !this.isVisible) {
      this.el.classList.add('visible')
      this.isVisible = true
    } else if (!shouldBeVisible && this.isVisible) {
      this.el.classList.remove('visible')
      this.isVisible = false
    }
  }
}

// Global instance to prevent duplicates
let instance: BackToTop | null = null

/**
 * Checks the configuration and mounts the Back to Top button if the current page is enabled.
 * Designed to be called safely on every page load.
 */
export function mountBackToTop(): void {
  // If already mounted, skip
  if (instance) return

  const currentPath = window.location.pathname
  const { enabledPaths } = backToTopConfig
  
  // Check if button should be rendered on this page
  const isEnabled = enabledPaths.includes('*') || enabledPaths.some(path => {
    // Handle root vs /index.html logic
    if (path === '/' && (currentPath === '/' || currentPath === '/index.html')) {
      return true
    }
    return currentPath === path
  })

  if (isEnabled) {
    instance = new BackToTop()
  }
}
