/**
 * Toast — Lightweight notification system
 */

let toastContainer: HTMLElement | null = null

function getContainer(): HTMLElement {
  if (!toastContainer) {
    toastContainer = document.createElement('div')
    toastContainer.className = 'admin-toast-container'
    document.body.appendChild(toastContainer)
  }
  return toastContainer
}

export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
  const container = getContainer()
  const toast = document.createElement('div')
  toast.className = `admin-toast ${type}`
  toast.textContent = message
  container.appendChild(toast)

  setTimeout(() => {
    toast.style.opacity = '0'
    toast.style.transition = 'opacity 0.2s'
    setTimeout(() => toast.remove(), 200)
  }, 3000)
}
