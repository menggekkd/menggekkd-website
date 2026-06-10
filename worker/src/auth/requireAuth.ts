import type { Env } from '../types.ts'
import { json } from '../http/json.ts'
import { extractAuthToken, extractBearerToken, verifyToken } from './token.ts'

export async function requireAuth(request: Request, env: Env): Promise<Response | null> {
  const token = extractBearerToken(request)
  if (!token || !(await verifyToken(token, env.JWT_SECRET))) {
    return json({ error: 'Unauthorized' }, 401)
  }
  return null // auth passed
}

export async function hasAuth(request: Request, env: Env): Promise<boolean> {
  const token = extractAuthToken(request)
  return !!token && await verifyToken(token, env.JWT_SECRET)
}
