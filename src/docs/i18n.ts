/**
 * docs.menggekkd.me — Bilingual UI dictionary
 * All display strings go through here. Layout functions must NOT hard-code text.
 */
import { getLang, type Lang } from '../data/i18n.ts'

type Strings = Record<string, string>

const en: Strings = {
  // ── Navigation ───────────────────────────────────────────────────
  'nav.back': 'Back to Knowledge Base',
  'nav.home': 'Knowledge Base',

  // ── Sections ──────────────────────────────────────────────────────
  'section.docs': 'Docs',
  'section.blog': 'Blog',
  'section.wiki': 'Wiki',
  'section.lab': 'Lab',
  'section.projects': 'Projects',

  'desc.docs': 'Technical documentation & guides',
  'desc.blog': 'Articles, devlog & thoughts',
  'desc.wiki': 'Lore, worldbuilding & references',
  'desc.lab': 'Experiments & playground',
  'desc.projects': 'Portfolio & project showcases',

  // ── Homepage ──────────────────────────────────────────────────────
  'home.title': 'Knowledge Base',
  'home.subtitle': 'Personal knowledge platform — docs, blog, wiki, lab, projects. A growing network of ideas.',
  'home.search': 'Search across all sections...',
  'home.sections': 'Sections',
  'home.recent': 'Recent Updates',
  'home.emptyTitle': 'A new knowledge space awaits',
  'home.emptyDesc': 'Documents published with <strong>Public</strong> visibility will appear here.<br>Create content in the <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Admin Panel</a>.',
  'home.footer': 'Powered by <a href="https://menggekkd.me">menggekkd.me</a> · Document Engine',
  'home.docsAcross': 'across',  // "X documents across Y sections"
  'home.docsAcrossSuffix': 'sections',  // "across 5 sections"

  // ── Section listing ───────────────────────────────────────────────
  'list.emptyTitle': 'Nothing here yet',
  'list.emptyDesc': 'Documents in <strong>{section}</strong> with <strong>Public</strong> visibility will appear here.<br>Create content in the <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Admin Panel</a>.',
  'list.search': 'Search in {section}...',

  // ── Folders sidebar ───────────────────────────────────────────────
  'folder.title': 'Folders',
  'folder.allDocs': 'All Documents',
  'folder.allPosts': 'All Posts',
  'folder.uncategorized': 'Uncategorized',

  // ── Blog specific ─────────────────────────────────────────────────
  'blog.subtitle': 'Articles, devlog & thoughts',

  // ── Wiki specific ─────────────────────────────────────────────────
  'wiki.subtitle': 'Lore, worldbuilding & references',

  // ── Lab specific ──────────────────────────────────────────────────
  'lab.subtitle': 'Experiments & playground',
  'lab.status.wip': 'WIP',
  'lab.status.done': 'Complete',

  // ── Projects specific ─────────────────────────────────────────────
  'projects.subtitle': 'Portfolio & project showcases',

  // ── Search ────────────────────────────────────────────────────────
  'search.all': 'All',
  'search.placeholder': 'Search across all sections...',
  'search.resultFor': 'result for',
  'search.resultsFor': 'results for',
  'search.in': 'in',
  'search.noQuery': 'Search the Knowledge Base',
  'search.noQueryDesc': 'Type a query to find documents across all sections.',
  'search.noResults': 'No results found',
  'search.noResultsDesc': 'Try different keywords or browse sections directly.',

  // ── Counts / Units ────────────────────────────────────────────────
  'unit.document': 'document',
  'unit.documents': 'documents',
  'unit.doc': 'doc',
  'unit.docs': 'docs',
  'unit.post': 'post',
  'unit.posts': 'posts',
  'unit.entry': 'entry',
  'unit.entries': 'entries',
  'unit.project': 'project',
  'unit.projects': 'projects',
  'unit.category': 'category',
  'unit.categories': 'categories',

  // ── Errors ────────────────────────────────────────────────────────
  'error.notFound': 'does not exist.',
  'error.private': 'This document is private.',
  'error.login': 'Log in',
  'error.back': '← Back to menggekkd.me',
}

const zh: Strings = {
  'nav.back': '返回知识库',
  'nav.home': '知识库',

  'section.docs': '文档',
  'section.blog': '博客',
  'section.wiki': '百科',
  'section.lab': '实验室',
  'section.projects': '项目',

  'desc.docs': '技术文档与指南',
  'desc.blog': '文章、开发日志与思考',
  'desc.wiki': '设定、世界观与参考资料',
  'desc.lab': '实验与游乐场',
  'desc.projects': '作品集与项目展示',

  'home.title': '知识库',
  'home.subtitle': '个人知识平台 — 文档、博客、百科、实验室、项目。一个不断生长的思想网络。',
  'home.search': '搜索所有内容...',
  'home.sections': '分类',
  'home.recent': '最近更新',
  'home.emptyTitle': '一个新的知识空间等待着你',
  'home.emptyDesc': '以<strong>公开</strong>可见性发布的文档将显示在此处。<br>在<a href="https://admin.menggekkd.me" style="color:var(--color-accent)">管理面板</a>中创建内容。',
  'home.footer': '由 <a href="https://menggekkd.me">menggekkd.me</a> 提供支持 · 文档引擎',
  'home.docsAcross': '共',
  'home.docsAcrossSuffix': '个分类',

  'list.emptyTitle': '这里还没有内容',
  'list.emptyDesc': '<strong>{section}</strong> 中以<strong>公开</strong>可见性发布的文档将显示在此处。<br>在<a href="https://admin.menggekkd.me" style="color:var(--color-accent)">管理面板</a>中创建内容。',
  'list.search': '在 {section} 中搜索...',

  'folder.title': '文件夹',
  'folder.allDocs': '全部文档',
  'folder.allPosts': '全部文章',
  'folder.uncategorized': '未分类',

  'blog.subtitle': '文章、开发日志与思考',
  'wiki.subtitle': '设定、世界观与参考资料',
  'lab.subtitle': '实验与游乐场',
  'lab.status.wip': '进行中',
  'lab.status.done': '已完成',

  'projects.subtitle': '作品集与项目展示',

  'search.all': '全部',
  'search.placeholder': '搜索所有内容...',
  'search.resultFor': '条结果，关键词',
  'search.resultsFor': '条结果，关键词',
  'search.in': '在',
  'search.noQuery': '搜索知识库',
  'search.noQueryDesc': '输入关键词以搜索所有分类中的文档。',
  'search.noResults': '未找到结果',
  'search.noResultsDesc': '尝试其他关键词，或直接浏览各分类。',

  'unit.document': '篇文档',
  'unit.documents': '篇文档',
  'unit.doc': '篇',
  'unit.docs': '篇',
  'unit.post': '篇文章',
  'unit.posts': '篇文章',
  'unit.entry': '个条目',
  'unit.entries': '个条目',
  'unit.project': '个项目',
  'unit.projects': '个项目',
  'unit.category': '个分类',
  'unit.categories': '个分类',

  'error.notFound': '不存在。',
  'error.private': '此文档为私密内容。',
  'error.login': '登录',
  'error.back': '← 返回 menggekkd.me',
}

const dicts: Record<Lang, Strings> = { en, zh }

/** Get a translated string by key, with optional variable substitution ({key}) */
export function t(key: string, vars?: Record<string, string>): string {
  const lang = getLang()
  let text = dicts[lang]?.[key] || dicts['en']?.[key] || key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, v)
    }
  }
  return text
}

/** Get section label in current language */
export function sectionLabel(s: string): string {
  return t(`section.${s}`)
}

/** Get section description in current language */
export function sectionDesc(s: string): string {
  return t(`desc.${s}`)
}

/** Plural-aware unit string */
export function unitLabel(key: string, count: number): string {
  const plural = count !== 1 ? (key + 's') : key
  return t(`unit.${plural}`)
}
