import { MAX_JSON_BYTES } from '../constants.ts'
import {
  parseResponse,
  type AnySchema,
  type SchemaOutput,
} from '../../../src/shared/contracts/index.ts'

export function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      ...extraHeaders,
    },
  })
}

export function hasSafeBodySize(request: Request, maxBytes: number): boolean {
  const contentLength = request.headers.get('Content-Length')
  if (!contentLength) return true
  const bytes = Number(contentLength)
  return Number.isFinite(bytes) && bytes <= maxBytes
}

async function readJsonBody<T>(request: Request, maxBytes = MAX_JSON_BYTES): Promise<T | null> {
  if (!hasSafeBodySize(request, maxBytes)) return null
  return request.json().catch(() => null) as Promise<T | null>
}

export async function parseJsonBody<TSchema extends AnySchema>(
  request: Request,
  schema: TSchema,
  maxBytes = MAX_JSON_BYTES,
): Promise<{ ok: true; data: SchemaOutput<TSchema> } | { ok: false; response: Response }> {
  const body = await readJsonBody<unknown>(request, maxBytes)
  if (body === null) return { ok: false, response: json({ error: 'Invalid body' }, 400) }
  try {
    return { ok: true, data: parseResponse(schema, body) }
  } catch {
    return { ok: false, response: json({ error: 'Invalid payload' }, 400) }
  }
}
