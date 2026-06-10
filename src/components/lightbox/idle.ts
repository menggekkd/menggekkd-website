import { IDLE_TIMEOUT_MS } from './constants.ts'

export class IdleTimer {
  private timer: ReturnType<typeof setTimeout> | null = null
  private readonly overlay: HTMLElement
  private readonly isOpen: () => boolean

  constructor(
    overlay: HTMLElement,
    isOpen: () => boolean,
  ) {
    this.overlay = overlay
    this.isOpen = isOpen
  }

  start(): void {
    if (this.timer) clearTimeout(this.timer)
    this.overlay.classList.remove('is-idle')
    this.timer = setTimeout(() => {
      if (this.isOpen()) this.overlay.classList.add('is-idle')
    }, IDLE_TIMEOUT_MS)
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.overlay.classList.remove('is-idle')
  }
}
