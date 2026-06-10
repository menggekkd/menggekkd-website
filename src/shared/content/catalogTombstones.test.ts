import { describe, expect, it } from 'vitest'
import {
  getVisibleCatalogItems,
  mergeCatalogItems,
  removeCatalogItemWithTombstone,
} from './catalogTombstones.ts'

interface Item {
  id: string
  label: string
  hidden?: boolean
}

const builtInItem: Item = { id: 'built-in', label: 'Built in' }
const customItem: Item = { id: 'custom', label: 'Custom' }

describe('catalog tombstones', () => {
  it('hides tombstones from visible catalog lists', () => {
    expect(getVisibleCatalogItems([{ ...builtInItem, hidden: true }, customItem])).toEqual([customItem])
  })

  it('uses hidden admin entries to suppress built-in fallback items', () => {
    expect(mergeCatalogItems([{ ...builtInItem, hidden: true }], [builtInItem])).toEqual([])
  })

  it('creates a tombstone when removing a built-in item', () => {
    expect(removeCatalogItemWithTombstone([builtInItem, customItem], [builtInItem], 'built-in')).toEqual([
      customItem,
      { ...builtInItem, hidden: true },
    ])
  })

  it('removes custom items without creating tombstones', () => {
    expect(removeCatalogItemWithTombstone([builtInItem, customItem], [builtInItem], 'custom')).toEqual([
      builtInItem,
    ])
  })
})
