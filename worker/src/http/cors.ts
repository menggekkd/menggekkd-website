const ALLOWED_ORIGINS = [
  'https://menggekkd.me',
  'https://menggekkd-website.pages.dev',
  'https://menggekkd-website-cz6.pages.dev',
]

function isLocalDevOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin)
    const normalizedHostname = hostname.replace(/^\[|\]$/g, '')
    return normalizedHostname === 'localhost' || normalizedHostname === '127.0.0.1' || normalizedHostname === '::1'
  } catch {
    return false
  }
}

function isMenggekkdPagesOrigin(origin: string): boolean {
  try {
    const { hostname, protocol } = new URL(origin)
    return protocol === 'https:' && (
      hostname === 'menggekkd-website.pages.dev'
      || hostname === 'menggekkd-website-cz6.pages.dev'
      || hostname.endsWith('.menggekkd-website.pages.dev')
      || hostname.endsWith('.menggekkd-website-cz6.pages.dev')
    )
  } catch {
    return false
  }
}

export function corsHeaders(origin: string | null): HeadersInit {
  const allowOrigin = origin && (
    ALLOWED_ORIGINS.includes(origin)
    || isLocalDevOrigin(origin)
    || isMenggekkdPagesOrigin(origin)
  ) ? origin : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,PUT,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
    'Access-Control-Max-Age': '86400',
  }
}
