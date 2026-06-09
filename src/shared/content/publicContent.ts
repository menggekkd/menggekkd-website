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
} from '../../admin/data/bridge.ts'

export type { AdminDocument as PublicDocument, DocFolder }

export function initPublicContent(): Promise<void> {
  return initDataBridge()
}

export { getMergedArtworks, getMergedEmbeds, getMergedWorkProcesses, fetchDocFolders }

export function getPublicDocuments(): AdminDocument[] {
  return getAdminDocuments()
}

export function getPublicDocument(slug: string): AdminDocument | undefined {
  return getAdminDocument(slug)
}

export function fetchPublicDocument(slug: string): Promise<AdminDocument | null> {
  return fetchAdminDocument(slug)
}

export function publicDocumentToIDocumentData(doc: AdminDocument, lang: 'en' | 'zh'): IDocumentData {
  return adminDocToIDocumentData(doc, lang)
}
