import * as v from 'valibot'
import {
  localizedStringSchema,
  nullableStringSchema,
  parseResponse,
  stringListSchema,
} from './common.ts'

export const imageRecordSchema = v.looseObject({
  id: v.string(),
  filename: v.string(),
  url: v.string(),
  webpUrl: v.optional(v.string()),
  thumbnailUrl: v.optional(v.string()),
  r2Key: v.optional(v.string()),
  size: v.number(),
  webpSize: v.optional(v.number()),
  width: v.optional(v.number()),
  height: v.optional(v.number()),
  aspectRatio: v.optional(v.number()),
  uploadedAt: v.string(),
  updatedAt: v.optional(v.string()),
  folders: v.optional(stringListSchema),
  tags: v.optional(stringListSchema),
  alt: v.optional(localizedStringSchema),
  description: v.optional(localizedStringSchema),
  altEn: v.optional(v.string()),
  altZh: v.optional(v.string()),
  descEn: v.optional(v.string()),
  descZh: v.optional(v.string()),
})

export const imageRecordListSchema = v.array(imageRecordSchema)

export const imageUploadResponseSchema = v.looseObject({
  ok: v.boolean(),
  images: imageRecordListSchema,
  count: v.number(),
})

export const imageFolderSchema = v.looseObject({
  id: v.string(),
  name: v.string(),
  parentId: nullableStringSchema,
  createdAt: v.string(),
})

export const imageFolderListSchema = v.array(imageFolderSchema)

export const imagePatchSchema = v.partial(v.strictObject({
  filename: v.string(),
  size: v.number(),
  width: v.number(),
  height: v.number(),
  aspectRatio: v.number(),
  uploadedAt: v.string(),
  folders: stringListSchema,
  tags: stringListSchema,
  alt: localizedStringSchema,
  description: localizedStringSchema,
  altEn: v.string(),
  altZh: v.string(),
  descEn: v.string(),
  descZh: v.string(),
}))

export const imageFolderPatchSchema = v.partial(v.strictObject({
  name: v.string(),
  parentId: nullableStringSchema,
}))

export const imageFolderPayloadSchema = v.strictObject({
  folderName: v.string(),
})

export const imageFoldersResponseSchema = v.looseObject({
  ok: v.boolean(),
  folders: stringListSchema,
})

export const imageUploadFoldersSchema = v.array(v.string())

export const imageDimensionsMapSchema = v.record(
  v.string(),
  v.looseObject({
    width: v.number(),
    height: v.number(),
    aspectRatio: v.number(),
  }),
)

export type ImageRecord = v.InferOutput<typeof imageRecordSchema>
export type ImageUploadResponse = v.InferOutput<typeof imageUploadResponseSchema>
export type ImageFolder = v.InferOutput<typeof imageFolderSchema>
export type ImagePatch = v.InferOutput<typeof imagePatchSchema>
export type ImageFolderPatch = v.InferOutput<typeof imageFolderPatchSchema>
export type ImageFolderPayload = v.InferOutput<typeof imageFolderPayloadSchema>
export type ImageFoldersResponse = v.InferOutput<typeof imageFoldersResponseSchema>
export type ImageDimensionsMap = v.InferOutput<typeof imageDimensionsMapSchema>

export function parseImageRecord(input: unknown): ImageRecord {
  return parseResponse(imageRecordSchema, input)
}

export function parseImageRecordList(input: unknown): ImageRecord[] {
  return parseResponse(imageRecordListSchema, input)
}

export function parseImageUploadResponse(input: unknown): ImageUploadResponse {
  return parseResponse(imageUploadResponseSchema, input)
}

export function parseImageFolderList(input: unknown): ImageFolder[] {
  return parseResponse(imageFolderListSchema, input)
}

export function parseImagePatch(input: unknown): ImagePatch {
  return parseResponse(imagePatchSchema, input)
}

export function parseImageFolderPatch(input: unknown): ImageFolderPatch {
  return parseResponse(imageFolderPatchSchema, input)
}

export function parseImageFolderPayload(input: unknown): ImageFolderPayload {
  return parseResponse(imageFolderPayloadSchema, input)
}

export function parseImageFoldersResponse(input: unknown): ImageFoldersResponse {
  return parseResponse(imageFoldersResponseSchema, input)
}

export function parseImageUploadFolders(input: unknown): string[] {
  return parseResponse(imageUploadFoldersSchema, input)
}

export function parseImageDimensionsMap(input: unknown): ImageDimensionsMap {
  return parseResponse(imageDimensionsMapSchema, input)
}
