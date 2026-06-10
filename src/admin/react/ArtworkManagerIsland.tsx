import { useMemo, useState, type ReactElement } from 'react'
import type { Artwork } from '../../data/artworks.ts'
import { downloadAsJSON, saveAdminArtworks } from '../data/bridge.ts'
import { showToast } from '../components/Toast.ts'
import { ArtworkEditorModal } from './artwork-manager/ArtworkEditorModal.tsx'
import { ArtworkList } from './artwork-manager/ArtworkList.tsx'
import { currentArtworks, removeArtworkFromCatalog } from './artwork-manager/helpers.ts'

export function ArtworkManagerIsland(): ReactElement {
  const [version, setVersion] = useState(0)
  const [modalId, setModalId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newModalNonce, setNewModalNonce] = useState(0)
  const artworks = useMemo(() => currentArtworks(), [version])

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

  function exportArtworks(): void {
    downloadAsJSON(currentArtworks(), 'artworks-export.json')
    showToast('Exported artworks.json', 'success')
  }

  async function deleteArtwork(id: string): Promise<void> {
    if (!window.confirm(`Delete artwork "${id}"?`)) return
    try {
      await saveAdminArtworks(removeArtworkFromCatalog(id))
      showToast('Artwork deleted', 'success')
      refresh()
    } catch (error) {
      console.error('[ArtworkManager] Delete failed:', error)
      showToast('Delete failed', 'error')
    }
  }

  const activeArtwork: Artwork | null = modalId ? currentArtworks().find(artwork => artwork.id === modalId) ?? null : null
  const isModalOpen = isCreating || !!activeArtwork

  return (
    <div data-react-island="artwork-manager">
      <ArtworkList
        artworks={artworks}
        onNew={openNewModal}
        onExport={exportArtworks}
        onEdit={setModalId}
        onDelete={id => void deleteArtwork(id)}
      />
      {isModalOpen ? (
        <ArtworkEditorModal
          key={activeArtwork?.id ?? `new-${newModalNonce}`}
          existing={activeArtwork}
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
