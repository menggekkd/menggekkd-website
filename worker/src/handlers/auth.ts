import { loginPayloadSchema } from '../../../src/shared/contracts/index.ts'
import { authCookieHeader, bytesEqual, createToken } from '../auth/token.ts'
import {
  AUTH_FAILED_LOGIN_LIMIT,
  AUTH_FAILED_LOGIN_WINDOW_SECONDS,
} from '../constants.ts'
import { json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'

function getClientKey(request: Request): string {
  const connectingIp = request.headers.get('CF-Connecting-IP')?.trim()
  if (connectingIp) return connectingIp

  const forwardedFor = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
  if (forwardedFor) return forwardedFor

  return new URL(request.url).hostname
}

function failedLoginKey(request: Request): string {
  return `auth:failed-login:${getClientKey(request)}`
}

async function getFailedLoginCount(request: Request, env: { DATA_KV: KVNamespace }): Promise<number> {
  const raw = await env.DATA_KV.get(failedLoginKey(request))
  const count = raw ? Number(raw) : 0
  return Number.isFinite(count) && count > 0 ? count : 0
}

async function recordFailedLogin(request: Request, env: { DATA_KV: KVNamespace }): Promise<void> {
  const key = failedLoginKey(request)
  const nextCount = (await getFailedLoginCount(request, env)) + 1
  await env.DATA_KV.put(key, String(nextCount), {
    expirationTtl: AUTH_FAILED_LOGIN_WINDOW_SECONDS,
  })
}

async function clearFailedLoginCount(request: Request, env: { DATA_KV: KVNamespace }): Promise<void> {
  await env.DATA_KV.delete(failedLoginKey(request))
}

export function registerAuthRoutes(router: Router): void {
  router.addRoute('POST', '/api/auth/login', async (request, env, _params) => {
    const parsed = await parseJsonBody(request, loginPayloadSchema)
    if (!parsed.ok) return parsed.response
    const { password } = parsed.data
    if (!password) return json({ error: 'Password required' }, 400)
    if (await getFailedLoginCount(request, env) >= AUTH_FAILED_LOGIN_LIMIT) {
      return json({ error: 'Too many login attempts. Please try again later.' }, 429)
    }

    const encoder = new TextEncoder()
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(password))
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')

    const actual = encoder.encode(hashHex)
    const expected = encoder.encode(env.ADMIN_PASSWORD_HASH)
    if (!bytesEqual(actual, expected)) {
      await recordFailedLogin(request, env)
      return json({ error: 'Invalid password' }, 401)
    }

    await clearFailedLoginCount(request, env)
    const token = await createToken(env.JWT_SECRET)
    return json({ token }, 200, { 'Set-Cookie': authCookieHeader(token) })
  })

  router.addRoute('POST', '/api/auth/logout', async (_request, _env, _params) => {
    return json({ ok: true }, 200, { 'Set-Cookie': authCookieHeader('', 0) })
  })
}
