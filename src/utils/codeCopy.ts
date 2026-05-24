/**
 * Shared code-block copy utility — used by DocumentPage & docs SPA
 */
import { getLang } from '../data/i18n.ts'

async function writeClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Fallback for older browsers / non-HTTPS contexts
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
  }
}

export function setupCodeBlockCopy(root: HTMLElement): void {
  const copyText = getLang() === 'zh' ? '复制' : 'Copy'
  const copiedText = getLang() === 'zh' ? '已复制' : 'Copied'
  const errorText = getLang() === 'zh' ? '失败' : 'Failed'

  root.querySelectorAll<HTMLButtonElement>('[data-copy-code]').forEach(button => {
    const label = button.querySelector<HTMLElement>('[data-copy-label]')
    if (label) label.textContent = copyText
    button.setAttribute('aria-label', copyText)

    button.addEventListener('click', async () => {
      const codeBlock = button.closest('.doc-code-block')
      const code = codeBlock?.querySelector('code')
      const codeText = code?.textContent ?? ''

      if (!codeText) return

      try {
        await writeClipboard(codeText)
        if (label) label.textContent = copiedText
        button.classList.add('is-copied')
      } catch {
        if (label) label.textContent = errorText
        button.classList.add('is-error')
      }

      button.addEventListener('animationend', () => {
        button.classList.remove('is-copied', 'is-error')
        if (label) label.textContent = copyText
      }, { once: true })
    })
  })
}
