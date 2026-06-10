import type { LocalizedString } from './i18n.ts'
import type { DocumentLanguage } from './documentTypes.ts'
import { renderMarkdown } from './documentMarkdown.ts'

const LANG_BLOCK_START_RE = /^:::\s*(?:lang\s+)?(en|zh)\s*$/i
const LANG_BLOCK_END_RE = /^:::\s*$/
const DOCUMENT_LANGS: DocumentLanguage[] = ['en', 'zh']

export function parseLocalizedMarkdownBody(markdown: string): LocalizedString {
  const linesByLang: Record<DocumentLanguage, string[]> = {
    en: [],
    zh: [],
  }
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let activeLang: DocumentLanguage | null = null
  let hasLocalizedBlocks = false
  let inCode = false

  lines.forEach(line => {
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      inCode = !inCode
    }

    if (!inCode) {
      const startMatch = trimmed.match(LANG_BLOCK_START_RE)
      if (startMatch) {
        activeLang = startMatch[1].toLowerCase() as DocumentLanguage
        hasLocalizedBlocks = true
        return
      }

      if (activeLang && LANG_BLOCK_END_RE.test(trimmed)) {
        activeLang = null
        return
      }
    }

    if (activeLang) {
      linesByLang[activeLang].push(line)
      return
    }

    DOCUMENT_LANGS.forEach(lang => linesByLang[lang].push(line))
  })

  if (!hasLocalizedBlocks) return markdown

  const rawContent = {
    en: linesByLang.en.join('\n').trim(),
    zh: linesByLang.zh.join('\n').trim(),
  }

  return {
    en: rawContent.en || rawContent.zh,
    zh: rawContent.zh || rawContent.en,
  }
}

export function renderLocalizedMarkdown(markdown: LocalizedString): LocalizedString {
  if (typeof markdown === 'string') return renderMarkdown(markdown)
  return {
    en: renderMarkdown(markdown.en),
    zh: renderMarkdown(markdown.zh),
  }
}
