export class PageScrollLock {
  private scrollYBeforeOpen = 0

  lock(): void {
    this.scrollYBeforeOpen = window.scrollY
    document.documentElement.style.scrollBehavior = 'auto'
    document.body.style.position = 'fixed'
    document.body.style.top = `-${this.scrollYBeforeOpen}px`
    document.body.style.left = '0'
    document.body.style.right = '0'
    document.body.style.width = '100%'
    document.body.style.overflow = 'hidden'
  }

  unlock(): void {
    document.body.style.position = ''
    document.body.style.top = ''
    document.body.style.left = ''
    document.body.style.right = ''
    document.body.style.width = ''
    document.body.style.overflow = ''
    window.scrollTo(0, this.scrollYBeforeOpen)
    document.documentElement.style.scrollBehavior = ''
  }
}
