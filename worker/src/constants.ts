export const AUTH_COOKIE_NAME = 'admin_token'
export const AUTH_FAILED_LOGIN_LIMIT = 5
export const AUTH_FAILED_LOGIN_WINDOW_SECONDS = 15 * 60
export const MAX_JSON_BYTES = 512 * 1024
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_UPLOAD_FILES = 10

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

export const KV_KEYS = {
  artworks: 'data:artworks',
  embeds: 'data:embeds',
  workProcesses: 'data:workProcesses',
  documents: 'data:documents',
  content: 'data:content',
  assets: 'data:assets',
} as const
