import { AUTH_COOKIE_KEY, AUTH_TOKEN_KEY } from './config.ts'

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

export function setAuthToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token)
  document.cookie = `${AUTH_COOKIE_KEY}=1; domain=.menggekkd.me; path=/; max-age=86400; SameSite=Lax; Secure`
}

export function clearAuthToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  document.cookie = `${AUTH_COOKIE_KEY}=; domain=.menggekkd.me; path=/; max-age=0; SameSite=Lax; Secure`
}

export function authHeaders(): Record<string, string> {
  const token = getAuthToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}
