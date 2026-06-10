import type { ReactElement } from 'react'
import type { AdminDocument } from '../../data/bridge.ts'

export function sectionIcon(section: string): string {
  const icons: Record<string, string> = {
    docs: 'fa-solid fa-file-lines',
    blog: 'fa-solid fa-pen-to-square',
    wiki: 'fa-solid fa-book',
    lab: 'fa-solid fa-flask',
    projects: 'fa-solid fa-cubes',
  }
  return icons[section] || 'fa-solid fa-file-lines'
}

export function sectionLabel(section: string): string {
  const labels: Record<string, string> = {
    docs: 'Docs',
    blog: 'Blog',
    wiki: 'Wiki',
    lab: 'Lab',
    projects: 'Projects',
  }
  return labels[section] || section
}

export function visibilityBadge(visibility: AdminDocument['visibility']): ReactElement {
  if (visibility === 'public') return <span style={{ color: 'var(--a-success)', fontSize: '0.75rem' }}><i className="fa-solid fa-globe" /> Public</span>
  if (visibility === 'unlisted') return <span style={{ color: 'var(--a-warning)', fontSize: '0.75rem' }}><i className="fa-solid fa-link" /> Unlisted</span>
  return <span style={{ color: 'var(--a-danger)', fontSize: '0.75rem' }}><i className="fa-solid fa-lock" /> Private</span>
}

export function titleText(document: AdminDocument): string {
  return typeof document.meta.title === 'string' ? document.meta.title : document.meta.title?.en || document.slug
}

export function makeDefaultDateDisplay(): { en: string; zh: string } {
  return {
    en: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    zh: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }),
  }
}
