import * as v from 'valibot'
import {
  localizedStringSchema,
  parseResponse,
  portfolioCategorySchema,
  stringListSchema,
  type AnySchema,
} from './common.ts'
import { getSafeEmbedUrl } from '../../utils/embedUrl.ts'

const externalUrlSchema = v.union([
  v.string(),
  v.array(v.string()),
])

export const artworkSchema = v.looseObject({
  id: v.string(),
  url: v.string(),
  thumbnail: v.string(),
  title: localizedStringSchema,
  description: localizedStringSchema,
  date: v.string(),
  category: portfolioCategorySchema,
  aspectRatio: v.number(),
  featured: v.boolean(),
  tags: v.optional(stringListSchema),
  externalUrl: v.optional(externalUrlSchema),
  hidden: v.optional(v.boolean()),
})

export const artworkListSchema = v.array(artworkSchema)

export const embedTypeSchema = v.picklist(['youtube', 'bilibili', 'sketchfab', 'generic'])

export const embedItemSchema = v.pipe(
  v.looseObject({
    id: v.string(),
    type: embedTypeSchema,
    iframeUrl: v.string(),
    externalUrl: v.optional(v.string()),
    title: localizedStringSchema,
    description: v.optional(localizedStringSchema),
    aspectRatio: v.number(),
    hidden: v.optional(v.boolean()),
  }),
  v.check(item => getSafeEmbedUrl(item.type, item.iframeUrl) !== null, 'Unsafe embed iframe URL'),
  v.transform(item => ({
    ...item,
    iframeUrl: getSafeEmbedUrl(item.type, item.iframeUrl)!,
  })),
)

export const embedItemListSchema = v.array(embedItemSchema)

export const processLayerSchema = v.looseObject({
  imageUrl: v.string(),
  label: localizedStringSchema,
  zIndex: v.number(),
})

export const workProcessSchema = v.looseObject({
  id: v.string(),
  title: localizedStringSchema,
  description: localizedStringSchema,
  date: v.string(),
  category: portfolioCategorySchema,
  tags: v.optional(stringListSchema),
  layers: v.array(processLayerSchema),
  hidden: v.optional(v.boolean()),
})

export const workProcessListSchema = v.array(workProcessSchema)

export type Artwork = v.InferOutput<typeof artworkSchema>
export type EmbedType = v.InferOutput<typeof embedTypeSchema>
export type EmbedItem = v.InferOutput<typeof embedItemSchema>
export type IProcessLayer = v.InferOutput<typeof processLayerSchema>
export type IWorkProcess = v.InferOutput<typeof workProcessSchema>

export function parseArtworkList(input: unknown): Artwork[] {
  return parseResponse(artworkListSchema, input)
}

export function parseEmbedItemList(input: unknown): EmbedItem[] {
  return parseResponse(embedItemListSchema, input)
}

export function parseWorkProcessList(input: unknown): IWorkProcess[] {
  return parseResponse(workProcessListSchema, input)
}

export function parsePortfolioList<TSchema extends AnySchema>(
  schema: TSchema,
  input: unknown,
): v.InferOutput<TSchema> {
  return parseResponse(schema, input)
}
