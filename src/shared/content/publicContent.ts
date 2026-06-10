import type { IDocumentData } from '../../data/document.ts'
import {
  adminDocToIDocumentData,
  fetchAdminDocument,
  fetchDocFolders,
  getAdminDocument,
  getAdminDocuments,
  getMergedArtworks,
  getMergedEmbeds,
  getMergedWorkProcesses,
  initDataBridge,
  type AdminDocument,
  type DocFolder,
} from './contentBridge.ts'
import { getAuthToken } from '../api/authToken.ts'

export type { AdminDocument as PublicDocument, DocFolder }

export function initPublicContent(): Promise<void> {
  return initDataBridge()
}

export { getMergedArtworks, getMergedEmbeds, getMergedWorkProcesses, fetchDocFolders }

export function getPublicDocuments(): AdminDocument[] {
  return getAdminDocuments().filter(isListedPublicDocument)
}

export function getPublicDocument(slug: string): AdminDocument | undefined {
  const doc = getAdminDocument(slug)
  return doc && isDirectlyReadableDocument(doc) ? doc : undefined
}

export async function fetchPublicDocument(slug: string): Promise<AdminDocument | null> {
  const doc = await fetchAdminDocument(slug)
  return doc && isDirectlyReadableDocument(doc) ? doc : null
}

export function publicDocumentToIDocumentData(doc: AdminDocument, lang: 'en' | 'zh'): IDocumentData {
  return adminDocToIDocumentData(doc, lang)
}

function isListedPublicDocument(doc: AdminDocument): boolean {
  return doc.visibility === 'public'
}

function isDirectlyReadableDocument(doc: AdminDocument): boolean {
  if (doc.visibility === 'public' || doc.visibility === 'unlisted') return true
  return doc.visibility === 'private' && !!getAuthToken()
}
