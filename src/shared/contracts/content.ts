import * as v from 'valibot'
import { parseResponse } from './common.ts'

export const contentCategorySchema = v.picklist(['page', 'document', 'block'])

export const contentRecordSchema = v.looseObject({
  id: v.string(),
  slug: v.string(),
  title: v.string(),
  body: v.string(),
  updatedAt: v.string(),
  category: contentCategorySchema,
})

export const contentRecordListSchema = v.array(contentRecordSchema)

export const contentUpsertSchema = v.looseObject({
  id: v.optional(v.string()),
  slug: v.optional(v.string()),
  title: v.optional(v.string(), ''),
  body: v.optional(v.string(), ''),
  updatedAt: v.optional(v.string()),
  category: v.optional(contentCategorySchema, 'page'),
})

export const assetTypeSchema = v.picklist(['image', 'video', 'model', 'other'])

export const assetRecordSchema = v.looseObject({
  id: v.string(),
  name: v.string(),
  type: assetTypeSchema,
  url: v.string(),
  meta: v.record(v.string(), v.string()),
  updatedAt: v.string(),
})

export const assetRecordListSchema = v.array(assetRecordSchema)

export const assetUpsertSchema = v.looseObject({
  id: v.optional(v.string()),
  name: v.optional(v.string()),
  type: v.optional(assetTypeSchema, 'other'),
  url: v.optional(v.string(), ''),
  meta: v.optional(v.record(v.string(), v.string()), {}),
  updatedAt: v.optional(v.string()),
})

export const adminStatsSchema = v.looseObject({
  imageCount: v.number(),
  contentCount: v.number(),
  assetCount: v.number(),
  totalStorageBytes: v.number(),
})

export type ContentCategory = v.InferOutput<typeof contentCategorySchema>
export type ContentRecord = v.InferOutput<typeof contentRecordSchema>
export type ContentUpsert = v.InferOutput<typeof contentUpsertSchema>
export type AssetType = v.InferOutput<typeof assetTypeSchema>
export type AssetRecord = v.InferOutput<typeof assetRecordSchema>
export type AssetUpsert = v.InferOutput<typeof assetUpsertSchema>
export type AdminStats = v.InferOutput<typeof adminStatsSchema>

export function parseContentRecord(input: unknown): ContentRecord {
  return parseResponse(contentRecordSchema, input)
}

export function parseContentRecordList(input: unknown): ContentRecord[] {
  return parseResponse(contentRecordListSchema, input)
}

export function parseContentUpsert(input: unknown): ContentUpsert {
  return parseResponse(contentUpsertSchema, input)
}

export function parseAssetRecord(input: unknown): AssetRecord {
  return parseResponse(assetRecordSchema, input)
}

export function parseAssetRecordList(input: unknown): AssetRecord[] {
  return parseResponse(assetRecordListSchema, input)
}

export function parseAssetUpsert(input: unknown): AssetUpsert {
  return parseResponse(assetUpsertSchema, input)
}

export function parseAdminStats(input: unknown): AdminStats {
  return parseResponse(adminStatsSchema, input)
}
