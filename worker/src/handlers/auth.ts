import { loginPayloadSchema } from '../../../src/shared/contracts/index.ts'
import { authCookieHeader, bytesEqual, createToken } from '../auth/token.ts'
import { json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'

export function registerAuthRoutes(router: Router): void {
  router.addRoute('POST', '/api/auth/login', async (request, env, _params) => {
    const parsed = await parseJsonBody(request, loginPayloadSchema)
    if (!parsed.ok) return parsed.response
    const { password } = parsed.data
    if (!password) return json({ error: 'Password required' }, 400)

    const encoder = new TextEncoder()
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(password))
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')

    const actual = encoder.encode(hashHex)
    const expected = encoder.encode(env.ADMIN_PASSWORD_HASH)
    if (!bytesEqual(actual, expected)) {
      return json({ error: 'Invalid password' }, 401)
    }

    const token = await createToken(env.JWT_SECRET)
    return json({ token }, 200, { 'Set-Cookie': authCookieHeader(token) })
  })

  router.addRoute('POST', '/api/auth/logout', async (_request, _env, _params) => {
    return json({ ok: true }, 200, { 'Set-Cookie': authCookieHeader('', 0) })
  })
}
