/**
 * Quick Actions Registry
 * ─────────────────────────────────────────────────────────────────────────────
 * Configurable dashboard quick-action buttons.
 * Register new actions via `registerQuickAction()`, get all via `getQuickActions()`.
 */

export interface QuickAction {
  /** Unique id for the action */
  id: string
  /** Button label */
  label: string
  /** FontAwesome icon class */
  icon: string
  /** CSS class for button styling (default: 'admin-btn-primary') */
  btnClass?: string
  /** Role-based visibility filter (empty = always visible) */
  roles?: string[]
  /** Action: nav-target id (e.g. 'images', 'artworks') — navigates using adminNavigate */
  navTarget?: string
  /** Action: custom click handler (called instead of nav) */
  onClick?: () => void
  /** Order weight (lower = first) */
  order?: number
}

const quickActions: QuickAction[] = [
  { id: 'upload-images', label: 'Upload Images', icon: 'fa-solid fa-upload', navTarget: 'images', order: 0 },
  { id: 'artwork-gallery', label: 'Artwork Gallery', icon: 'fa-solid fa-paintbrush', navTarget: 'artworks', order: 1 },
  { id: 'new-document', label: 'New Document', icon: 'fa-solid fa-file-circle-plus', navTarget: 'documents', order: 2 },
  { id: 'manage-embeds', label: 'Embeds', icon: 'fa-solid fa-code', navTarget: 'embeds', order: 3 },
  { id: 'work-process', label: 'Work Process', icon: 'fa-solid fa-list-check', navTarget: 'workproc', order: 4, btnClass: 'admin-btn-secondary' },
  { id: 'markdown-editor', label: 'Markdown Editor', icon: 'fa-solid fa-pen-to-square', navTarget: 'editor', order: 5, btnClass: 'admin-btn-secondary' },
  { id: 'asset-manager', label: 'Asset Manager', icon: 'fa-solid fa-box-archive', navTarget: 'assets', order: 6, btnClass: 'admin-btn-secondary' },
]

/** Get all registered quick actions (sorted by order) */
export function getQuickActions(): QuickAction[] {
  return [...quickActions].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
}

/** Register a new Quick Action dynamically (or override an existing one) */
export function registerQuickAction(action: QuickAction): void {
  const idx = quickActions.findIndex(a => a.id === action.id)
  if (idx >= 0) quickActions[idx] = action
  else quickActions.push(action)
}

/** Remove a Quick Action by id */
export function unregisterQuickAction(id: string): void {
  const idx = quickActions.findIndex(a => a.id === id)
  if (idx >= 0) quickActions.splice(idx, 1)
}
