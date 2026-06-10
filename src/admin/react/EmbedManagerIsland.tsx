import { useMemo, useState, type ReactElement } from 'react'
import { showToast } from '../components/Toast.ts'
import { downloadAsJSON, saveAdminEmbeds } from '../data/bridge.ts'
import { EmbedList } from './embed-manager/EmbedList.tsx'
import { EmbedModal } from './embed-manager/EmbedModal.tsx'
import { currentEmbeds, removeEmbedFromCatalog } from './embed-manager/helpers.ts'

export function EmbedManagerIsland(): ReactElement {
  const [version, setVersion] = useState(0)
  const [modalId, setModalId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newModalNonce, setNewModalNonce] = useState(0)
  const embeds = useMemo(() => currentEmbeds(), [version])

  function refresh(): void {
    setVersion(value => value + 1)
  }

  function openNewModal(): void {
    setNewModalNonce(value => value + 1)
    setModalId(null)
    setIsCreating(true)
  }

  function closeModal(): void {
    setIsCreating(false)
    setModalId(null)
  }

  async function deleteEmbed(id: string): Promise<void> {
    if (!window.confirm(`Delete "${id}"?`)) return
    try {
      await saveAdminEmbeds(removeEmbedFromCatalog(id))
      showToast('Embed deleted', 'success')
      refresh()
    } catch (error) {
      console.error('[EmbedManager] Delete failed:', error)
      showToast('Delete failed', 'error')
    }
  }

  function exportEmbeds(): void {
    downloadAsJSON(currentEmbeds(), 'embeds-export.json')
    showToast('Exported', 'success')
  }

  const activeEmbed = modalId ? currentEmbeds().find(embed => embed.id === modalId) ?? null : null
  const isModalOpen = isCreating || !!activeEmbed

  return (
    <div data-react-island="embed-manager">
      <EmbedList
        embeds={embeds}
        onCreate={openNewModal}
        onDelete={id => void deleteEmbed(id)}
        onEdit={setModalId}
        onExport={exportEmbeds}
      />
      {isModalOpen ? (
        <EmbedModal
          key={activeEmbed?.id ?? `new-${newModalNonce}`}
          existing={activeEmbed}
          onClose={closeModal}
          onSaved={() => {
            closeModal()
            refresh()
          }}
        />
      ) : null}
    </div>
  )
}
