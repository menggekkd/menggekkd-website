import * as v from 'valibot'

export const langSchema = v.picklist(['en', 'zh'])
export type Lang = v.InferOutput<typeof langSchema>

export const localizedObjectSchema = v.pipe(
  v.looseObject({
    en: v.optional(v.string(), ''),
    zh: v.optional(v.string(), ''),
  }),
  v.transform((value): Record<Lang, string> => ({
    en: value.en,
    zh: value.zh,
  })),
)

export const localizedStringSchema = v.union([
  v.string(),
  localizedObjectSchema,
])

export type LocalizedString = v.InferOutput<typeof localizedStringSchema>

export const sectionSchema = v.picklist(['docs', 'blog', 'wiki', 'lab', 'projects'])
export type Section = v.InferOutput<typeof sectionSchema>

export const visibilitySchema = v.picklist(['public', 'unlisted', 'private'])
export type Visibility = v.InferOutput<typeof visibilitySchema>

export const portfolioCategorySchema = v.picklist(['illustrations', '3d', 'videos'])
export type PortfolioCategory = v.InferOutput<typeof portfolioCategorySchema>

export const okResponseSchema = v.looseObject({
  ok: v.boolean(),
})

export const countedOkResponseSchema = v.looseObject({
  ok: v.boolean(),
  count: v.number(),
})

export const errorResponseSchema = v.looseObject({
  error: v.string(),
})

export type OkResponse = v.InferOutput<typeof okResponseSchema>
export type CountedOkResponse = v.InferOutput<typeof countedOkResponseSchema>
export type ErrorResponse = v.InferOutput<typeof errorResponseSchema>

export type AnySchema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>
export type SchemaOutput<TSchema extends AnySchema> = v.InferOutput<TSchema>

export class ContractParseError extends Error {
  issues: v.BaseIssue<unknown>[]

  constructor(issues: v.BaseIssue<unknown>[]) {
    const summary = issues.length > 0
      ? v.summarize(issues as [v.BaseIssue<unknown>, ...v.BaseIssue<unknown>[]])
      : 'Unknown validation issue'
    super(`Invalid API payload: ${summary}`)
    this.name = 'ContractParseError'
    this.issues = issues
  }
}

export function parseResponse<TSchema extends AnySchema>(
  schema: TSchema,
  input: unknown,
): v.InferOutput<TSchema> {
  const result = v.safeParse(schema, input)
  if (!result.success) {
    throw new ContractParseError([...result.issues])
  }
  return result.output
}

export function safeParseResponse<TSchema extends AnySchema>(
  schema: TSchema,
  input: unknown,
): v.SafeParseResult<TSchema> {
  return v.safeParse(schema, input)
}

export function isContractParseError(error: unknown): error is ContractParseError {
  return error instanceof ContractParseError
}

export const stringListSchema = v.array(v.string())

export const optionalStringListSchema = v.optional(stringListSchema)

export const nullableStringSchema = v.nullable(v.string())
