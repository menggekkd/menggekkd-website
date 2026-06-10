export interface ImageRecord {
  id: string
  filename: string
  url: string
  thumbnailUrl?: string
  size: number
  uploadedAt: string
  category?: string
}

export interface ContentRecord {
  id: string
  slug: string
  title: string
  body: string
  updatedAt: string
  category: 'page' | 'document' | 'block'
}

export interface AssetRecord {
  id: string
  name: string
  type: 'image' | 'video' | 'model' | 'other'
  url: string
  meta: Record<string, string>
  updatedAt: string
}

export interface Env {
  // KV Namespaces (create in Cloudflare Dashboard)
  ADMIN_KV: KVNamespace   // Stores content, assets, image metadata
  // R2 Bucket (create in Cloudflare Dashboard)
  ADMIN_R2: R2Bucket      // Stores uploaded images
  // Secrets (set via: wrangler secret put ADMIN_JWT_SECRET)
  ADMIN_JWT_SECRET?: string
  ADMIN_PASSWORD_HASH?: string
}
