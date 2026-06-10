import type { Env } from '../types.ts'
import { json } from '../http/json.ts'
import { extractAuthToken, extractBearerToken, verifyToken } from './token.ts'

const LOCAL_DEV_AUTH_TOKEN = 'dev-local-admin'

function isLocalDevRequest(request: Request): boolean {
  const { hostname } = new URL(request.url)
  const normalizedHostname = hostname.replace(/^\[|\]$/g, '')
  return normalizedHostname === 'localhost' || normalizedHostname === '127.0.0.1' || normalizedHostname === '::1'
}

function isLocalDevToken(request: Request, token: string): boolean {
  return token === LOCAL_DEV_AUTH_TOKEN && isLocalDevRequest(request)
}

export async function requireAuth(request: Request, env: Env): Promise<Response | null> {
  const token = extractBearerToken(request)
  if (!token || (!isLocalDevToken(request, token) && !(await verifyToken(token, env.JWT_SECRET)))) {
    return json({ error: 'Unauthorized' }, 401)
  }
  return null // auth passed
}

export async function hasAuth(request: Request, env: Env): Promise<boolean> {
  const token = extractAuthToken(request)
  return !!token && (isLocalDevToken(request, token) || await verifyToken(token, env.JWT_SECRET))
}
