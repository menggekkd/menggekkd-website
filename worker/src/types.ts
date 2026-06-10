export interface Env {
  DATA_KV: KVNamespace
  IMAGE_R2: R2Bucket
  DB: D1Database
  ADMIN_PASSWORD_HASH: string
  JWT_SECRET: string
}
