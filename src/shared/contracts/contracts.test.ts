import { describe, expect, it } from 'vitest'
import {
  adminDocumentListSchema,
  artworkListSchema,
  embedItemListSchema,
  imagePatchSchema,
  loginPayloadSchema,
  parseAdminDocumentList,
  parseImagePatch,
  parseLoginPayload,
  parsePortfolioList,
  parseResponse,
} from './index.ts'

describe('shared API contracts', () => {
  it('parses a valid admin document list and rejects invalid visibility', () => {
    const doc = {
      slug: 'hello-world',
      meta: { title: { en: 'Hello', zh: '你好' } },
      rawContent: { en: '# Hello', zh: '# 你好' },
      section: 'docs',
      visibility: 'public',
      folders: ['root'],
      seo: {
        enabled: true,
        title: { en: 'Hello', zh: '你好' },
        description: { en: 'Short', zh: '簡短' },
      },
      createdAt: '2026-06-08T00:00:00.000Z',
      updatedAt: '2026-06-08T00:00:00.000Z',
    }

    expect(parseAdminDocumentList([doc])).toEqual([doc])
    expect(() => parseResponse(adminDocumentListSchema, [{ ...doc, visibility: 'draft' }])).toThrow(/Invalid API payload/)
  })

  it('allows image metadata patches but rejects unknown image fields', () => {
    expect(parseImagePatch({
      filename: 'miku.webp',
      alt: { en: 'Miku', zh: '初音' },
      folders: ['illustrations'],
      tags: ['blue'],
    })).toMatchObject({ filename: 'miku.webp' })

    expect(() => parseResponse(imagePatchSchema, { unknown: 'field' })).toThrow(/Invalid API payload/)
  })

  it('parses auth and portfolio payloads used by Worker routes', () => {
    expect(parseLoginPayload({ password: 'secret' })).toEqual({ password: 'secret' })
    expect(parseResponse(loginPayloadSchema, { password: 'secret' })).toEqual({ password: 'secret' })
    expect(parsePortfolioList(artworkListSchema, [{
      id: 'aw-1',
      url: '/a.webp',
      thumbnail: '/a.webp',
      title: 'A',
      description: { en: 'A', zh: '甲' },
      date: '2026-06-08',
      category: 'illustrations',
      aspectRatio: 1,
      featured: false,
      externalUrl: ['https://example.com'],
    }])).toHaveLength(1)
  })

  it('rejects unsafe embed iframe URLs at the API boundary', () => {
    const baseEmbed = {
      id: 'em-1',
      type: 'youtube',
      iframeUrl: 'https://www.youtube.com/embed/aQeS11u-OvQ?rel=0',
      title: { en: 'Video', zh: '影片' },
      aspectRatio: 16 / 9,
    }

    expect(parseResponse(embedItemListSchema, [baseEmbed])).toHaveLength(1)
    expect(() => parseResponse(embedItemListSchema, [{
      ...baseEmbed,
      iframeUrl: 'javascript:alert(1)',
    }])).toThrow(/Invalid API payload/)
    expect(() => parseResponse(embedItemListSchema, [{
      ...baseEmbed,
      iframeUrl: 'https://evil.example/embed\" onload=\"alert(1)',
    }])).toThrow(/Invalid API payload/)
  })
})
