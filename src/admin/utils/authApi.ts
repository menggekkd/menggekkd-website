import { API_BASE } from '../../shared/api/config.ts'
import { clearAuthToken, getAuthToken, setAuthToken } from '../../shared/api/authToken.ts'
import { ApiError } from '../../shared/api/httpClient.ts'
import {
  loginPayloadSchema,
  parseLoginResponse,
  parseResponse,
} from '../../shared/contracts/index.ts'

const LOCAL_DEV_AUTH_TOKEN = 'dev-local-admin'

export async function login(password: string): Promise<string> {
  const payload = parseResponse(loginPayloadSchema, { password })
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'include',
  })

  if (res.ok) {
    const { token } = parseLoginResponse(await res.json())
    setAuthToken(token)
    return token
  }

  const errText = await res.text().catch(() => 'Network error')
  console.error('[API] Login failed:', res.status, errText)
  throw new ApiError(res.status || 0, `Login failed — check your connection`)
}

export function logout(): void {
  fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {})
  clearAuthToken()
}

export function isAuthenticated(): boolean {
  return !!getAuthToken()
}

function getCurrentHostname(): string {
  return typeof window !== 'undefined' ? window.location.hostname : ''
}

export function isLocalDevAuthAllowed(hostname = getCurrentHostname()): boolean {
  const normalizedHostname = hostname.replace(/^\[|\]$/g, '')
  return import.meta.env.DEV && (normalizedHostname === 'localhost' || normalizedHostname === '127.0.0.1' || normalizedHostname === '::1')
}

export function enableLocalDevAuth(hostname = getCurrentHostname()): boolean {
  if (!isLocalDevAuthAllowed(hostname)) return false
  setAuthToken(LOCAL_DEV_AUTH_TOKEN)
  return true
}
