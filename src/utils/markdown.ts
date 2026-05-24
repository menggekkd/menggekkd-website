/**
 * Shared Markdown Engine — converts Markdown to HTML
 * Used by: Admin save pipeline + Admin preview + Document rendering
 */
import { marked } from 'marked'

// Configure marked for code blocks compatible with DocumentPage CSS
const renderer = new marked.Renderer()

renderer.code = function ({ text, lang }: { text: string; lang?: string }): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const langLabel = lang || 'plaintext'
  return `<div class="doc-code-block">
<div class="doc-code-header">
<span class="doc-code-type">${langLabel}</span>
<button class="doc-code-copy" onclick="(function(b){var p=b.parentElement.nextElementSibling.querySelector('code');navigator.clipboard.writeText(p.textContent||'').then(function(){b.classList.add('is-copied');b.innerHTML='<i class=\\'fa-solid fa-check\\'></i> Copied';setTimeout(function(){b.classList.remove('is-copied');b.innerHTML='<i class=\\'fa-regular fa-copy\\'></i> Copy'},2000)}).catch(function(){b.classList.add('is-error');setTimeout(function(){b.classList.remove('is-error')},1500)})})(this)"><i class="fa-regular fa-copy"></i> Copy</button>
</div>
<pre><code>${escaped}</code></pre>
</div>`
}

// Links open in same tab (not _blank)
renderer.link = function ({ href, title, text }: { href: string; title?: string | null; text: string }): string {
  const titleAttr = title ? ` title="${title}"` : ''
  return `<a href="${href}"${titleAttr}>${text}</a>`
}

marked.setOptions({
  renderer,
  gfm: true,
  breaks: true,
})

/**
 * Convert Markdown string to HTML using the shared engine.
 */
export function markdownToHtml(md: string): string {
  if (!md) return ''
  return marked.parse(md) as string
}
