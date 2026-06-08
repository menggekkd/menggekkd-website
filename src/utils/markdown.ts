/**
 * Comprehensive Markdown Engine — powered by marked v18
 * ─────────────────────────────────────────────────────────────────────────────
 * Features beyond standard GFM:
 *   • Footnote syntax [^label] → auto-collected footnote section + tooltip
 *   • Emoji shortcodes :smile: → 😄 (GitHub-style, ~80 emojis)
 *   • Definition lists (PHP Markdown Extra style)
 *   • Auto-linked URLs (bare https?://...)
 *   • Code blocks with language label + copy button
 *   • Strikethrough, task lists, tables (via GFM)
 *
 * Used by: Admin save → Admin preview → Document Page rendering
 */
import { marked, Renderer } from 'marked'
import createDOMPurify from 'dompurify'

// ══════════════════════════════════════════════════════════════════════════════
// Emoji shortcode map (GitHub-style)
// ══════════════════════════════════════════════════════════════════════════════

const EMOJI_MAP: Record<string, string> = {
  smile: '😄', laughing: '😆', blush: '😊', heart: '❤️', heartpulse: '💗',
  '+1': '👍', '-1': '👎', ok_hand: '👌', clap: '👏', wave: '👋',
  rocket: '🚀', sparkles: '✨', zap: '⚡', fire: '🔥', tada: '🎉',
  warning: '⚠️', info: 'ℹ️', question: '❓', bulb: '💡', book: '📖',
  link: '🔗', lock: '🔒', key: '🔑', hammer: '🔨', wrench: '🔧',
  gear: '⚙️', tools: '🛠️', package: '📦', inbox: '📥', mail: '📧',
  calendar: '📆', clock: '🕐', hourglass: '⏳', stopwatch: '⏱️',
  check: '✅', x: '❌', construction: '🚧', recycle: '♻️',
  sun: '☀️', moon: '🌙', star: '⭐', cloud: '☁️', rain: '🌧️',
  bug: '🐛', computer: '💻', floppy: '💾', cd: '💿', iphone: '📱',
  memo: '📝', pencil: '✏️', art: '🎨', music: '🎵', movie: '🎬',
  camera: '📷', video: '📹', microphone: '🎤', headphones: '🎧',
  thumbsup: '👍', thumbsdown: '👎', pray: '🙏', eyes: '👀',
  arrow_up: '⬆️', arrow_down: '⬇️', arrow_left: '⬅️', arrow_right: '➡️',
  globe: '🌐', home: '🏠', tree: '🌳', gift: '🎁', trophy: '🏆',
  medal: '🏅', crown: '👑', gem: '💎', money: '💰', shopping: '🛒',
  coffee: '☕', pizza: '🍕', cake: '🎂', beer: '🍺', wine: '🍷',
  cat: '🐱', dog: '🐶', fish: '🐟', bird: '🐦',
}

// ══════════════════════════════════════════════════════════════════════════════
// Pre-processors
// ══════════════════════════════════════════════════════════════════════════════

function processEmoji(md: string): string {
  return md.replace(/:([a-z0-9_+-]+):/gi, (_, name) => EMOJI_MAP[name.toLowerCase()] || _)
}

function processAutoLinks(md: string): string {
  return md.replace(/(?<![(<\["\'])(https?:\/\/[^\s<>\[\]()"]+[^\s<>\[\]()".,;:!?\]\)])/g, '<$1>')
}

interface Footnote {
  label: string
  content: string
}

function processFootnotes(md: string): { html: string; footnotes: Footnote[] } {
  const footnotes: Footnote[] = []
  const defRegex = /^\[\^([^\]]+)\]:\s+(.+)$/gm
  let match: RegExpExecArray | null

  while ((match = defRegex.exec(md)) !== null) {
    footnotes.push({ label: match[1], content: match[2].trim() })
  }

  let processed = md.replace(defRegex, '')

  // Replace inline [^label] with sup reference links
  processed = processed.replace(/\[\^([^\]]+)\](?!\:)/g, (_, label) => {
    const idx = footnotes.findIndex(f => f.label === label)
    if (idx >= 0) {
      const safeLabel = escapeAttr(label)
      return `<sup class="doc-footnote-ref" id="fnref-${safeLabel}"><a href="#fn-${safeLabel}" title="${escapeAttr(footnotes[idx].content)}">[${idx + 1}]</a></sup>`
    }
    return `[^${label}]`
  })

  return { html: processed, footnotes }
}

function processDefinitionLists(md: string): string {
  return md.replace(/^(.+)\n((?:: .+(?:\n|$))+)/gm, (_, term, defs) => {
    const items = defs.trim().split('\n').map((d: string) => `<dd>${escapeHtml(d.replace(/^: /, ''))}</dd>`).join('')
    return `<dl class="doc-def-list"><dt>${escapeHtml(term)}</dt>${items}</dl>`
  })
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/"/g, '&quot;')
}

function isAllowedLink(href: string): boolean {
  if (href.startsWith('#') || href.startsWith('/')) return true
  try {
    const url = new URL(href, 'https://menggekkd.me')
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:'
  } catch {
    return false
  }
}

function sanitizeHtml(html: string): string {
  return createDOMPurify(window as unknown as Parameters<typeof createDOMPurify>[0]).sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel', 'data-copy-code', 'data-copy-label', 'aria-label', 'aria-hidden'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/|#)/i,
  })
}

// ══════════════════════════════════════════════════════════════════════════════
// Footnote section builder
// ══════════════════════════════════════════════════════════════════════════════

function buildFootnoteSection(footnotes: Footnote[]): string {
  if (footnotes.length === 0) return ''
  return `
<div class="doc-footnotes">
  <hr>
  <h2 class="doc-footnotes-title" id="footnotes">Footnotes</h2>
  <ol class="doc-footnotes-list">
    ${footnotes.map(f => `
    <li id="fn-${f.label}" class="doc-footnote-item">
      <p>${f.content} <a href="#fnref-${f.label}" class="doc-footnote-backref" title="Jump back to reference">↩</a></p>
    </li>`).join('')}
  </ol>
</div>`
}

// ══════════════════════════════════════════════════════════════════════════════
// Marked configuration
// ══════════════════════════════════════════════════════════════════════════════

const renderer = new Renderer()

renderer.code = function (tok: { text: string; lang?: string }): string {
  const escaped = tok.text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const langLabel = escapeHtml(tok.lang || 'plaintext')
  return `<div class="doc-code-block">
<div class="doc-code-header">
<span class="doc-code-type">${langLabel}</span>
<button class="doc-code-copy" type="button" data-copy-code aria-label="Copy code"><i class="fa-regular fa-copy" aria-hidden="true"></i><span data-copy-label>Copy</span></button>
</div>
<pre><code>${escaped}</code></pre>
</div>`
}

renderer.link = function (tok: { href: string; title?: string | null; text: string }): string {
  if (!isAllowedLink(tok.href)) return tok.text
  const titleAttr = tok.title ? ` title="${escapeAttr(tok.title)}"` : ''
  const isExternal = tok.href.startsWith('http://') || tok.href.startsWith('https://')
  const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
  return `<a href="${escapeAttr(tok.href)}"${titleAttr}${targetAttr}>${tok.text}</a>`
}

renderer.heading = function (tok: { text: string; depth: number }): string {
  const id = tok.text.toLowerCase().replace(/[^\w]+/g, '-').replace(/(^-|-$)/g, '')
  return `<h${tok.depth} id="${escapeAttr(id)}">${tok.text}</h${tok.depth}>`
}

marked.use({ renderer, gfm: true, breaks: false })

// ══════════════════════════════════════════════════════════════════════════════
// Public API
// ══════════════════════════════════════════════════════════════════════════════

export function markdownToHtml(md: string): string {
  if (!md) return ''

  let processed = md
  processed = processEmoji(processed)
  processed = processAutoLinks(processed)
  processed = processDefinitionLists(processed)

  const { html, footnotes } = processFootnotes(processed)

  let result = marked.parse(html) as string

  result += buildFootnoteSection(footnotes)

  return sanitizeHtml(result)
}
