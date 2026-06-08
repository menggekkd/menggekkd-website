import * as v from 'valibot'
import {
  localizedObjectSchema,
  localizedStringSchema,
  nullableStringSchema,
  parseResponse,
  sectionSchema,
  stringListSchema,
  visibilitySchema,
} from './common.ts'

export const documentSeoTypeSchema = v.picklist(['website', 'profile', 'article'])

export const documentMetaItemSchema = v.object({
  label: localizedStringSchema,
  value: localizedStringSchema,
})

export const documentMetaSchema = v.object({
  title: v.optional(localizedStringSchema, 'Untitled Document'),
  summary: v.optional(localizedStringSchema),
  date: v.optional(v.string()),
  dateLabel: v.optional(localizedStringSchema),
  dateDisplay: v.optional(localizedStringSchema),
  eyebrow: v.optional(localizedStringSchema),
  badges: v.optional(v.array(localizedStringSchema)),
  items: v.optional(v.array(documentMetaItemSchema)),
})

export const documentSeoSchema = v.object({
  enabled: v.boolean(),
  title: localizedObjectSchema,
  description: localizedObjectSchema,
})

export const adminDocumentSchema = v.looseObject({
  slug: v.string(),
  meta: documentMetaSchema,
  rawContent: v.looseObject({
    en: v.string(),
    zh: v.string(),
  }),
  section: sectionSchema,
  visibility: visibilitySchema,
  folders: stringListSchema,
  seo: documentSeoSchema,
  createdAt: v.string(),
  updatedAt: v.string(),
})

export const adminDocumentListSchema = v.array(adminDocumentSchema)

export const docFolderSchema = v.looseObject({
  id: v.string(),
  section: sectionSchema,
  name: v.string(),
  parentId: nullableStringSchema,
  createdAt: v.string(),
})

export const docFolderListSchema = v.array(docFolderSchema)

export const docFolderPatchSchema = v.strictObject({
  name: v.optional(v.string()),
  parentId: v.optional(nullableStringSchema),
})

export const documentFolderPayloadSchema = v.strictObject({
  folderId: v.string(),
})

export const documentFoldersResponseSchema = v.looseObject({
  ok: v.boolean(),
  folders: stringListSchema,
})

export type DocumentSEOType = v.InferOutput<typeof documentSeoTypeSchema>
export type IDocumentMetaItem = v.InferOutput<typeof documentMetaItemSchema>
export type IDocumentMeta = v.InferOutput<typeof documentMetaSchema>
export type AdminDocument = v.InferOutput<typeof adminDocumentSchema>
export type DocFolder = v.InferOutput<typeof docFolderSchema>
export type DocFolderPatch = v.InferOutput<typeof docFolderPatchSchema>
export type DocumentFolderPayload = v.InferOutput<typeof documentFolderPayloadSchema>
export type DocumentFoldersResponse = v.InferOutput<typeof documentFoldersResponseSchema>

export function parseAdminDocument(input: unknown): AdminDocument {
  return parseResponse(adminDocumentSchema, input)
}

export function parseAdminDocumentList(input: unknown): AdminDocument[] {
  return parseResponse(adminDocumentListSchema, input)
}

export function parseDocFolderList(input: unknown): DocFolder[] {
  return parseResponse(docFolderListSchema, input)
}

export function parseDocFolderPatch(input: unknown): DocFolderPatch {
  return parseResponse(docFolderPatchSchema, input)
}

export function parseDocumentFolderPayload(input: unknown): DocumentFolderPayload {
  return parseResponse(documentFolderPayloadSchema, input)
}

export function parseDocumentFoldersResponse(input: unknown): DocumentFoldersResponse {
  return parseResponse(documentFoldersResponseSchema, input)
}
