import type { SectionModelDoc } from './sectionModels.ts'

export function sectionIconFA(section: string): string {
  const icons: Record<string, string> = {
    docs: 'fa-solid fa-file-lines',
    blog: 'fa-solid fa-pen-to-square',
    wiki: 'fa-solid fa-book',
    lab: 'fa-solid fa-flask',
    projects: 'fa-solid fa-cubes',
  }
  return icons[section] || 'fa-solid fa-file-lines'
}

export function getLocalizedText(value: SectionModelDoc['meta']['title'] | SectionModelDoc['meta']['summary'], fallback = ''): string {
  if (!value) return fallback
  return typeof value === 'string' ? value : value.en || fallback
}
