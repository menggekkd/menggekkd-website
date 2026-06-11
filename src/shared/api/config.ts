export interface ResolveApiBaseOptions {
  prod: boolean
  explicitBase?: string
}

export function resolveApiBase({ prod, explicitBase }: ResolveApiBaseOptions): string {
  const cleanBase = explicitBase?.trim().replace(/\/$/, '')
  if (cleanBase) return cleanBase

  return prod ? '' : 'http://localhost:8787'
}

export const API_BASE = resolveApiBase({
  prod: import.meta.env.PROD,
  explicitBase: import.meta.env.VITE_API_BASE,
})

export const AUTH_TOKEN_KEY = 'admin_auth_token'
// Browser-readable marker only. The Worker auth cookie is HttpOnly and named
// separately in worker/src/constants.ts.
export const AUTH_COOKIE_KEY = 'admin_auth'
