// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest'
import publicContentSource from './publicContent.ts?raw'
import * as publicContent from './publicContent.ts'

const bridgeMocks = vi.hoisted(() => ({
  adminDocToIDocumentData: vi.fn((doc: unknown, lang: 'en' | 'zh') => ({ doc, lang })),
  fetchAdminDocument: vi.fn(async (slug: string) => ({ slug, visibility: 'public' })),
  fetchDocFolders: vi.fn(async (section: string) => [{ id: section }]),
  getAdminDocument: vi.fn((slug: string) => ({ slug, visibility: 'public' })),
  getAdminDocuments: vi.fn(() => [{ slug: 'hello-world', visibility: 'public' }]),
  getMergedArtworks: vi.fn((items: unknown[]) => [{ id: 'artwork', items }]),
  getMergedEmbeds: vi.fn((items: unknown[]) => [{ id: 'embed', items }]),
  getMergedWorkProcesses: vi.fn((items: unknown[]) => [{ id: 'process', items }]),
  initDataBridge: vi.fn(async () => undefined),
  getAuthToken: vi.fn(() => null as string | null),
}))

vi.mock('./contentBridge.ts', () => ({
  adminDocToIDocumentData: bridgeMocks.adminDocToIDocumentData,
  fetchAdminDocument: bridgeMocks.fetchAdminDocument,
  fetchDocFolders: bridgeMocks.fetchDocFolders,
  getAdminDocument: bridgeMocks.getAdminDocument,
  getAdminDocuments: bridgeMocks.getAdminDocuments,
  getMergedArtworks: bridgeMocks.getMergedArtworks,
  getMergedEmbeds: bridgeMocks.getMergedEmbeds,
  getMergedWorkProcesses: bridgeMocks.getMergedWorkProcesses,
  initDataBridge: bridgeMocks.initDataBridge,
}))

vi.mock('../api/authToken.ts', () => ({
  getAuthToken: bridgeMocks.getAuthToken,
}))

describe('public content adapter', () => {
  it('does not depend on the admin implementation module', () => {
    expect(publicContentSource).not.toContain('../../admin/')
  })

  it('exposes only public read/init helpers at runtime', () => {
    expect(Object.keys(publicContent).sort()).toEqual([
      'fetchDocFolders',
      'fetchPublicDocument',
      'getMergedArtworks',
      'getMergedEmbeds',
      'getMergedWorkProcesses',
      'getPublicDocument',
      'getPublicDocuments',
      'initPublicContent',
      'publicDocumentToIDocumentData',
    ])
  })

  it('delegates public read helpers to the compatibility bridge', async () => {
    const builtIn = [{ id: 'built-in' }]
    const doc = { slug: 'hello-world' }

    await publicContent.initPublicContent()
    publicContent.getMergedArtworks(builtIn as never[])
    publicContent.getMergedEmbeds(builtIn as never[])
    publicContent.getMergedWorkProcesses(builtIn as never[])
    publicContent.getPublicDocuments()
    publicContent.getPublicDocument('hello-world')
    await publicContent.fetchPublicDocument('hello-world')
    await publicContent.fetchDocFolders('docs')
    publicContent.publicDocumentToIDocumentData(doc as never, 'en')

    expect(bridgeMocks.initDataBridge).toHaveBeenCalledTimes(1)
    expect(bridgeMocks.getMergedArtworks).toHaveBeenCalledWith(builtIn)
    expect(bridgeMocks.getMergedEmbeds).toHaveBeenCalledWith(builtIn)
    expect(bridgeMocks.getMergedWorkProcesses).toHaveBeenCalledWith(builtIn)
    expect(bridgeMocks.getAdminDocuments).toHaveBeenCalledTimes(1)
    expect(bridgeMocks.getAdminDocument).toHaveBeenCalledWith('hello-world')
    expect(bridgeMocks.fetchAdminDocument).toHaveBeenCalledWith('hello-world')
    expect(bridgeMocks.fetchDocFolders).toHaveBeenCalledWith('docs')
    expect(bridgeMocks.adminDocToIDocumentData).toHaveBeenCalledWith(doc, 'en')
  })

  it('lists only public documents from the shared cache', () => {
    bridgeMocks.getAdminDocuments.mockReturnValueOnce([
      { slug: 'public-guide', visibility: 'public' },
      { slug: 'private-note', visibility: 'private' },
      { slug: 'unlisted-note', visibility: 'unlisted' },
    ])

    expect(publicContent.getPublicDocuments()).toEqual([
      { slug: 'public-guide', visibility: 'public' },
    ])
  })

  it('does not expose cached private documents to public direct reads after logout', () => {
    bridgeMocks.getAuthToken.mockReturnValueOnce(null)
    bridgeMocks.getAdminDocument.mockReturnValueOnce({ slug: 'private-note', visibility: 'private' })

    expect(publicContent.getPublicDocument('private-note')).toBeUndefined()
  })

  it('allows authenticated direct reads of cached private documents for admin preview', () => {
    bridgeMocks.getAuthToken.mockReturnValueOnce('token')
    bridgeMocks.getAdminDocument.mockReturnValueOnce({ slug: 'private-note', visibility: 'private' })

    expect(publicContent.getPublicDocument('private-note')).toEqual({
      slug: 'private-note',
      visibility: 'private',
    })
  })

  it('filters private documents returned by direct API reads when no admin token remains', async () => {
    bridgeMocks.getAuthToken.mockReturnValueOnce(null)
    bridgeMocks.fetchAdminDocument.mockResolvedValueOnce({ slug: 'private-note', visibility: 'private' })

    await expect(publicContent.fetchPublicDocument('private-note')).resolves.toBeNull()
  })
})
