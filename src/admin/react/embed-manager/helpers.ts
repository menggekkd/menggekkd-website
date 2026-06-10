import { embeds as builtInEmbeds } from '../../../data/embeds.ts'
import type { EmbedItem, EmbedType } from '../../../data/embeds.ts'
import { getVisibleCatalogItems, removeCatalogItemWithTombstone } from '../../../shared/content/catalogTombstones.ts'
import { getAdminEmbeds } from '../../data/bridge.ts'

export const EMBED_TYPES: EmbedType[] = ['youtube', 'bilibili', 'sketchfab', 'generic']

export function currentEmbeds(): EmbedItem[] {
  const adminEmbeds = getAdminEmbeds()
  return getVisibleCatalogItems(adminEmbeds.length > 0 ? adminEmbeds : builtInEmbeds)
}

export function storedEmbeds(): EmbedItem[] {
  const adminEmbeds = getAdminEmbeds()
  return adminEmbeds.length > 0 ? adminEmbeds : builtInEmbeds
}

export function removeEmbedFromCatalog(id: string): EmbedItem[] {
  return removeCatalogItemWithTombstone(storedEmbeds(), builtInEmbeds, id)
}

export function embedTitle(embed: EmbedItem): string {
  return typeof embed.title === 'string' ? embed.title : embed.title.en
}

export function shortUrl(url: string): string {
  return `${url.slice(0, 50)}${url.length > 50 ? '...' : ''}`
}

export function getAutoExternalUrl(type: EmbedType, iframeUrl: string): string | null {
  if (type === 'youtube') {
    const match = iframeUrl.match(/(?:embed\/|watch\?v=)([a-zA-Z0-9_-]+)/)
    return match ? `https://youtu.be/${match[1]}` : null
  }

  if (type === 'bilibili') {
    const match = iframeUrl.match(/bvid=([a-zA-Z0-9]+)/) || iframeUrl.match(/\/video\/(BV[a-zA-Z0-9]+)/)
    return match ? `https://www.bilibili.com/video/${match[1]}/` : null
  }

  if (type === 'sketchfab') {
    const match = iframeUrl.match(/(?:models\/|embed\/)([a-f0-9]{32})/)
    return match ? `https://sketchfab.com/3d-models/${match[1]}` : null
  }

  return null
}
