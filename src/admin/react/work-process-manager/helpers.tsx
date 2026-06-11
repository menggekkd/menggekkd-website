import type { ReactElement } from 'react'
import { WorkProcessViewIsland, type IProcessLayer } from '../../../site/components/WorkProcessViewIsland.tsx'
import { workProcesses as builtInWorkProcesses } from '../../../data/work-process.ts'
import type { IWorkProcess } from '../../../data/work-process.ts'
import { getVisibleCatalogItems, removeCatalogItemWithTombstone } from '../../../shared/content/catalogTombstones.ts'
import { getAdminWorkProcesses } from '../../data/bridge.ts'

export function currentProcesses(): IWorkProcess[] {
  const adminProcesses = getAdminWorkProcesses()
  return getVisibleCatalogItems(adminProcesses.length > 0 ? adminProcesses : builtInWorkProcesses)
}

export function storedProcesses(): IWorkProcess[] {
  const adminProcesses = getAdminWorkProcesses()
  return adminProcesses.length > 0 ? adminProcesses : builtInWorkProcesses
}

export function removeProcessFromCatalog(id: string): IWorkProcess[] {
  return removeCatalogItemWithTombstone(storedProcesses(), builtInWorkProcesses, id)
}

export function localizedText(text: IWorkProcess['title']): string {
  return typeof text === 'string' ? text : text.en
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function createEmptyProcess(): IWorkProcess {
  return {
    id: `wp-${Date.now()}`,
    title: { en: '', zh: '' },
    description: { en: '', zh: '' },
    date: today(),
    category: '3d',
    layers: [],
  }
}

export function normalizeLayers(layers: IProcessLayer[]): IProcessLayer[] {
  return layers.map(layer => ({
    imageUrl: layer.imageUrl,
    label: typeof layer.label === 'string' ? { en: layer.label, zh: layer.label } : { en: layer.label.en, zh: layer.label.zh },
    zIndex: layer.zIndex,
  }))
}

export function normalizeLayerLabel(label: IProcessLayer['label']): { en: string; zh: string } {
  return typeof label === 'string' ? { en: label, zh: label } : { en: label.en, zh: label.zh }
}

export function renderPreview(layers: IProcessLayer[]): ReactElement {
  if (layers.length === 0) {
    return <span style={{ color: 'var(--a-text-3)', fontSize: '0.8rem' }}>Add layers to preview</span>
  }

  return (
    <div style={{ width: '100%', aspectRatio: '16 / 10', position: 'relative' }}>
      <WorkProcessViewIsland layers={layers} />
    </div>
  )
}
