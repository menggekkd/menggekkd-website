import {
  parseAssetRecordList,
  parseContentRecordList,
  type AssetRecord,
  type ContentRecord,
} from '../../shared/contracts/index.ts'

const LS_CONTENT_KEY = 'admin_local_content'
const LS_ASSETS_KEY = 'admin_local_assets'

export function getLocalContent(): ContentRecord[] {
  try {
    return parseContentRecordList(JSON.parse(localStorage.getItem(LS_CONTENT_KEY) || '[]'))
  } catch {
    return []
  }
}

export function saveLocalContent(record: ContentRecord): void {
  const existing = getLocalContent()
  const idx = existing.findIndex(c => c.slug === record.slug)
  if (idx >= 0) existing[idx] = record
  else existing.push(record)
  localStorage.setItem(LS_CONTENT_KEY, JSON.stringify(existing))
}

export function deleteLocalContent(slug: string): void {
  const filtered = getLocalContent().filter(c => c.slug !== slug)
  localStorage.setItem(LS_CONTENT_KEY, JSON.stringify(filtered))
}

export function getLocalAssets(): AssetRecord[] {
  try {
    return parseAssetRecordList(JSON.parse(localStorage.getItem(LS_ASSETS_KEY) || '[]'))
  } catch {
    return []
  }
}

export function saveLocalAsset(record: AssetRecord): void {
  const existing = getLocalAssets()
  const idx = existing.findIndex(a => a.name === record.name)
  if (idx >= 0) existing[idx] = record
  else existing.push(record)
  localStorage.setItem(LS_ASSETS_KEY, JSON.stringify(existing))
}

export function deleteLocalAsset(name: string): void {
  const filtered = getLocalAssets().filter(a => a.name !== name)
  localStorage.setItem(LS_ASSETS_KEY, JSON.stringify(filtered))
}
