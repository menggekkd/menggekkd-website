export interface CatalogItemWithVisibility {
  id: string
  hidden?: boolean
}

export function getVisibleCatalogItems<T extends CatalogItemWithVisibility>(items: readonly T[]): T[] {
  return items.filter(item => !item.hidden)
}

export function mergeCatalogItems<T extends CatalogItemWithVisibility>(admin: readonly T[], builtIn: readonly T[]): T[] {
  if (admin.length === 0) return [...builtIn]

  const adminIds = new Set(admin.map(item => item.id))
  return [
    ...getVisibleCatalogItems(admin),
    ...builtIn.filter(item => !adminIds.has(item.id)),
  ]
}

export function removeCatalogItemWithTombstone<T extends CatalogItemWithVisibility>(
  items: readonly T[],
  builtIn: readonly T[],
  id: string,
): T[] {
  const nextItems = items.filter(item => item.id !== id)
  const builtInItem = builtIn.find(item => item.id === id)
  if (!builtInItem) return nextItems

  return [
    ...nextItems,
    { ...builtInItem, hidden: true },
  ]
}
