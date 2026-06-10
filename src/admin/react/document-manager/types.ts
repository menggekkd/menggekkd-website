export const SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const

export type Section = typeof SECTIONS[number]
