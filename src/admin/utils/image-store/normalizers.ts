import type { ImageRecord } from '../../../shared/contracts/index.ts'

export function normalizeImageRecord(record: ImageRecord): ImageRecord {
  return {
    ...record,
    folders: record.folders || [],
    alt: (record.altEn || record.altZh) ? { en: record.altEn || '', zh: record.altZh || '' } : undefined,
    description: (record.descEn || record.descZh) ? { en: record.descEn || '', zh: record.descZh || '' } : undefined,
  }
}
