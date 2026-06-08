export type EmbedUrlType = 'youtube' | 'bilibili' | 'sketchfab' | 'generic'

const UNSAFE_URL_CHARS = /["'`<>\u0000-\u001f\u007f]/
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])

export function getSafeEmbedUrl(type: EmbedUrlType | string, rawUrl: string): string | null {
  const trimmed = rawUrl.trim()
  if (!trimmed || UNSAFE_URL_CHARS.test(trimmed)) return null

  try {
    const url = new URL(trimmed.startsWith('//') ? `https:${trimmed}` : trimmed)
    if (url.protocol !== 'https:') return null

    if (type === 'youtube') {
      return YOUTUBE_HOSTS.has(url.hostname) && /^\/embed\/[A-Za-z0-9_-]+$/.test(url.pathname)
        ? url.href
        : null
    }

    if (type === 'bilibili') {
      return url.hostname === 'player.bilibili.com' && url.pathname === '/player.html' && !!url.searchParams.get('bvid')
        ? url.href
        : null
    }

    if (type === 'sketchfab') {
      return url.hostname === 'sketchfab.com' && /^\/models\/[a-f0-9]{32}\/embed$/i.test(url.pathname)
        ? url.href
        : null
    }

    return type === 'generic' ? url.href : null
  } catch {
    return null
  }
}
