import { error, json } from './http'
import type { Env } from './types'

const TOKEN_TTL_SECONDS = 86400

export async function verifyAuth(request: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_JWT_SECRET) return false

  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return false
  const token = authHeader.slice(7)

  return verifyToken(token, env.ADMIN_JWT_SECRET)
}

export async function handleLogin(request: Request, env: Env): Promise<Response> {
  if (!env.ADMIN_PASSWORD_HASH || !env.ADMIN_JWT_SECRET) {
    return error('Admin secrets are not configured', 500)
  }

  const body = await request.json().catch(() => ({})) as { password?: string }
  const password = body.password || ''

  // Hash the provided password
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

  const actual = encoder.encode(hashHex)
  const expected = encoder.encode(env.ADMIN_PASSWORD_HASH)

  if (!bytesEqual(actual, expected)) {
    return error('Invalid password', 401)
  }

  const token = await createToken(env.ADMIN_JWT_SECRET)

  return json({ token })
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

async function createToken(secret: string): Promise<string> {
  const payload = JSON.stringify({
    sub: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  })
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  const sigHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')
  return `${btoa(payload)}.${sigHex}`
}

async function verifyToken(token: string, secret: string): Promise<boolean> {
  try {
    const [payloadB64, sigHex] = token.split('.')
    if (!payloadB64 || !sigHex || !/^[a-f0-9]+$/i.test(sigHex) || sigHex.length % 2 !== 0) return false
    const payload = atob(payloadB64)
    const { exp } = JSON.parse(payload)
    if (typeof exp !== 'number' || Date.now() / 1000 > exp) return false

    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    )
    const sigBytes = new Uint8Array(sigHex.match(/.{2}/g)!.map(b => parseInt(b, 16)))
    return crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payload))
  } catch {
    return false
  }
}
