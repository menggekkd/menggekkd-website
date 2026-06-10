import { useMemo, useState, type ReactElement } from 'react'
import { showToast } from '../components/Toast.ts'
import { downloadAsJSON, saveAdminWorkProcesses } from '../data/bridge.ts'
import { currentProcesses } from './work-process-manager/helpers.tsx'
import { WorkProcessList } from './work-process-manager/WorkProcessList.tsx'
import { WorkProcessModal } from './work-process-manager/WorkProcessModal.tsx'

export function WorkProcessManagerIsland(): ReactElement {
  const [version, setVersion] = useState(0)
  const [modalId, setModalId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newModalNonce, setNewModalNonce] = useState(0)
  const processes = useMemo(() => currentProcesses(), [version])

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

  function exportProcesses(): void {
    downloadAsJSON(currentProcesses(), 'work-processes.json')
    showToast('Exported', 'success')
  }

  async function deleteProcess(id: string): Promise<void> {
    if (!window.confirm(`Delete "${id}"?`)) return
    try {
      await saveAdminWorkProcesses(currentProcesses().filter(process => process.id !== id))
      showToast('Deleted', 'success')
      refresh()
    } catch (error) {
      console.error('[WorkProcessManager] Delete failed:', error)
      showToast('Delete failed', 'error')
    }
  }

  const activeProcess = modalId ? currentProcesses().find(process => process.id === modalId) ?? null : null
  const isModalOpen = isCreating || !!activeProcess

  return (
    <div data-react-island="work-process-manager">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3><i className="fa-solid fa-images" /> Work Process</h3>
          <div className="admin-toolbar">
            <span style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{processes.length} processes</span>
            <button className="admin-btn admin-btn-secondary admin-btn-sm" id="wp-export-btn" type="button" onClick={exportProcesses}>
              <i className="fa-solid fa-download" /> Export
            </button>
            <button className="admin-btn admin-btn-primary admin-btn-sm" id="wp-new-btn" type="button" onClick={openNewModal}>
              <i className="fa-solid fa-plus" /> New
            </button>
          </div>
        </div>
        <div className="admin-table-wrap" id="wp-table-container">
          <WorkProcessList
            processes={processes}
            onCreate={openNewModal}
            onEdit={setModalId}
            onDelete={id => void deleteProcess(id)}
          />
        </div>
      </div>
      {isModalOpen ? (
        <WorkProcessModal
          key={activeProcess?.id ?? `new-${newModalNonce}`}
          existing={activeProcess}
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
