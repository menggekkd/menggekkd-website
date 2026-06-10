interface CodeFenceInfo {
  language: string
  label: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/`/g, '&#96;')
}

function renderInlineMarkdown(source: string): string {
  let html = escapeHtml(source)

  html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)/g, (_match, alt, src, title) => {
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    return `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}"${titleAttr} loading="lazy">`
  })

  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)/g, (_match, text, href, title) => {
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    return `<a href="${escapeAttr(href)}"${titleAttr}>${text}</a>`
  })

  html = html
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')

  return html
}

function renderParagraph(lines: string[]): string {
  return `<p>${renderInlineMarkdown(lines.join(' '))}</p>`
}

function renderList(lines: string[], ordered: boolean): string {
  const tag = ordered ? 'ol' : 'ul'
  const items = lines.map(line => {
    const text = ordered
      ? line.replace(/^\d+\.\s+/, '')
      : line.replace(/^[-*]\s+/, '')
    return `<li>${renderInlineMarkdown(text)}</li>`
  })
  return `<${tag}>${items.join('')}</${tag}>`
}

function renderTable(lines: string[]): string | null {
  if (lines.length < 2 || !/^\|?[\s:-]+\|[\s|:-]+$/.test(lines[1].trim())) return null

  const parseRow = (line: string) => line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim())

  const header = parseRow(lines[0])
  const bodyRows = lines.slice(2).map(parseRow)

  return [
    '<table>',
    '<thead><tr>',
    ...header.map(cell => `<th>${renderInlineMarkdown(cell)}</th>`),
    '</tr></thead>',
    '<tbody>',
    ...bodyRows.map(row => `<tr>${row.map(cell => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`),
    '</tbody>',
    '</table>',
  ].join('')
}

function parseCodeFenceInfo(info: string): CodeFenceInfo {
  const source = info.trim()
  if (!source) return { language: '', label: 'Code' }

  const labelMatch = source.match(/\b(?:label|title)=["']([^"']+)["']/)
  const language = source.split(/\s+/)[0] ?? ''
  const inlineLabel = source
    .replace(language, '')
    .replace(/\b(?:label|title)=["'][^"']+["']/, '')
    .trim()

  return {
    language,
    label: labelMatch?.[1] ?? inlineLabel ?? language,
  }
}

export function renderMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  let paragraph: string[] = []
  let list: string[] = []
  let orderedList = false
  let table: string[] = []
  let quote: string[] = []
  let code: string[] = []
  let inCode = false
  let codeInfo: CodeFenceInfo = { language: '', label: 'Code' }

  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push(renderParagraph(paragraph))
    paragraph = []
  }

  const flushList = () => {
    if (!list.length) return
    blocks.push(renderList(list, orderedList))
    list = []
  }

  const flushQuote = () => {
    if (!quote.length) return
    blocks.push(`<blockquote>${renderParagraph(quote)}</blockquote>`)
    quote = []
  }

  const flushTable = () => {
    if (!table.length) return
    const rendered = renderTable(table)
    if (rendered) blocks.push(rendered)
    else table.forEach(line => blocks.push(renderParagraph([line])))
    table = []
  }

  const flushCode = () => {
    const langClass = codeInfo.language ? ` class="language-${escapeAttr(codeInfo.language)}"` : ''
    const label = codeInfo.label || codeInfo.language || 'Code'
    blocks.push([
      '<div class="doc-code-block">',
      '<div class="doc-code-header">',
      `<span class="doc-code-type">${escapeHtml(label)}</span>`,
      '<button class="doc-code-copy" type="button" data-copy-code aria-label="Copy code"><i class="fa-regular fa-copy" aria-hidden="true"></i><span data-copy-label>Copy</span></button>',
      '</div>',
      `<pre><code${langClass}>${escapeHtml(code.join('\n'))}</code></pre>`,
      '</div>',
    ].join(''))
    code = []
    codeInfo = { language: '', label: 'Code' }
  }

  const flushAll = () => {
    flushParagraph()
    flushList()
    flushQuote()
    flushTable()
  }

  for (const line of lines) {
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      if (inCode) {
        flushCode()
        inCode = false
      } else {
        flushAll()
        inCode = true
        codeInfo = parseCodeFenceInfo(trimmed.slice(3))
      }
      continue
    }

    if (inCode) {
      code.push(line)
      continue
    }

    if (!trimmed) {
      flushAll()
      continue
    }

    if (/^#{1,4}\s+/.test(trimmed)) {
      flushAll()
      const level = trimmed.match(/^#+/)![0].length
      const text = trimmed.replace(/^#{1,4}\s+/, '')
      blocks.push(`<h${level}>${renderInlineMarkdown(text)}</h${level}>`)
      continue
    }

    if (/^---+$/.test(trimmed)) {
      flushAll()
      blocks.push('<hr>')
      continue
    }

    if (trimmed.startsWith('> ')) {
      flushParagraph()
      flushList()
      flushTable()
      quote.push(trimmed.replace(/^>\s?/, ''))
      continue
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      flushParagraph()
      flushQuote()
      flushTable()
      const isOrdered = /^\d+\.\s+/.test(trimmed)
      if (list.length && orderedList !== isOrdered) flushList()
      orderedList = isOrdered
      list.push(trimmed)
      continue
    }

    if (trimmed.includes('|')) {
      flushParagraph()
      flushList()
      flushQuote()
      table.push(trimmed)
      continue
    }

    flushList()
    flushQuote()
    flushTable()
    paragraph.push(trimmed)
  }

  if (inCode) flushCode()
  flushAll()

  return blocks.join('\n')
}
