/**
 * embeds.ts — Embedded media data source (YouTube / Sketchfab / generic iFrame)
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all embedded media.
 * UI components must not hard-code any embed data — read from here only.
 *
 * aspectRatio: width / height of the iframe (16/9 for most video content)
 */

export type EmbedType = 'youtube' | 'bilibili' | 'sketchfab' | 'generic'

export interface EmbedItem {
  id: string
  type: EmbedType
  iframeUrl: string     // the src URL passed directly to <iframe>
  title: string
  description?: string
  aspectRatio: number   // width ÷ height
}

export const embeds: EmbedItem[] = [
  {
    id: 'em-001',
    type: 'youtube',
    // Replace VIDEO_ID with your actual YouTube video ID
    iframeUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    title: 'Sample YouTube Video 1',
    description: 'A placeholder YouTube embed. Replace with your actual video.',
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-002',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    title: 'Sample YouTube Video 2',
    description: 'A placeholder YouTube embed. Replace with your actual video.',
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-003',
    type: 'sketchfab',
    // Replace MODEL_ID with your actual Sketchfab model ID
    iframeUrl: 'https://sketchfab.com/models/MODEL_ID/embed?autospin=0&autostart=0',
    title: 'Sample 3D Model',
    description: 'A placeholder Sketchfab embed. Replace with your actual model.',
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-004',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1xx411c7mD&page=1&high_quality=1&danmaku=0&autoplay=0',
    title: 'Sample Bilibili Video',
    description: 'A placeholder Bilibili embed.',
    aspectRatio: 16 / 9,
  },
]
