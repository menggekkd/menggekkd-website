/**
 * TagGroup — Skill / Software Tag Cards
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders a labeled group of pill-shaped tags (with optional icons or images).
 *
 * Usage:
 *   import { createTagGroup } from '../components/TagGroup.ts'
 *   const group = createTagGroup({
 *     label: 'SKILLS',
 *     modifier: 'skill',
 *     tags: skillTags,
 *     getLocalizedHref: (h) => getLocalized(h, lang),
 *   })
 *   parent.appendChild(group)
 */

import type { TagItem } from '../data/skills.ts'
import type { LocalizedString } from '../data/i18n.ts'

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface TagGroupConfig {
  /** Group heading label (already localized by caller) */
  label: string
  /** CSS modifier: 'skill' | 'software' */
  modifier: 'skill' | 'software'
  /** Tag items to render */
  tags: TagItem[]
  /** Function to resolve LocalizedString hrefs */
  resolveHref: (href: LocalizedString) => string
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createTagGroup(config: TagGroupConfig): HTMLElement {
  const { label, modifier, tags, resolveHref } = config

  const group = document.createElement('div')
  group.className = `about-tag-group about-tag-group--${modifier}`

  const groupLabel = document.createElement('p')
  groupLabel.className = 'about-tag-group-label'
  groupLabel.textContent = label
  group.appendChild(groupLabel)

  const row = document.createElement('div')
  row.className = 'about-tags'

  tags.forEach(item => {
    const resolvedHref = item.href ? resolveHref(item.href) : ''
    const tag = resolvedHref
      ? document.createElement('a')
      : document.createElement('span')

    tag.className = `about-tag about-tag--${modifier}`

    if (resolvedHref) {
      (tag as HTMLAnchorElement).href = resolvedHref
      ;(tag as HTMLAnchorElement).target = '_blank'
      ;(tag as HTMLAnchorElement).rel = 'noopener noreferrer'
      tag.classList.add('about-tag--link')
    }

    // Media: image or icon
    let mediaHtml = ''
    if (item.image) {
      mediaHtml = `<img src="${item.image}" alt="" class="about-tag-img" aria-hidden="true" loading="lazy" />`
    } else if (item.icon) {
      mediaHtml = `<i class="${item.icon}" aria-hidden="true"></i>`
    }

    tag.innerHTML = `${mediaHtml}<span class="about-tag-text">${item.label}</span>`
    row.appendChild(tag)
  })

  group.appendChild(row)
  return group
}
