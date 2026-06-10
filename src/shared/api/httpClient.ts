import { API_BASE } from './config.ts'
import { authHeaders } from './authToken.ts'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions<T> {
  method: string
  path: string
  body?: unknown
  parser?: (input: unknown) => T
  timeoutMs?: number
}

export async function apiRequest<T>({
  method,
  path,
  body,
  parser,
  timeoutMs = 3000,
}: RequestOptions<T>): Promise<T> {
  const headers: Record<string, string> = {
    ...authHeaders(),
  }
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'include',
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }))
      throw new ApiError(res.status, err.message || 'Request failed')
    }

    const data = await res.json()
    return parser ? parser(data) : data as T
  } finally {
    clearTimeout(timeoutId)
  }
}
