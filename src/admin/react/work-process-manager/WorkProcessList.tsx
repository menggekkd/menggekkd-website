import type { ReactElement } from 'react'
import type { IWorkProcess } from '../../../data/work-process.ts'
import { localizedText } from './helpers.tsx'

interface WorkProcessListProps {
  processes: IWorkProcess[]
  onCreate: () => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

export function WorkProcessList({ processes, onCreate, onEdit, onDelete }: WorkProcessListProps): ReactElement {
  if (processes.length === 0) {
    return (
      <div className="admin-empty-state">
        <i className="fa-solid fa-layer-group" />
        <h3>No work processes yet</h3>
        <p>Add a before-and-after work process to showcase your 3D modeling workflow stages.</p>
        <button className="admin-btn admin-btn-primary" id="wp-empty-new-btn" type="button" onClick={onCreate}>
          <i className="fa-solid fa-plus" /> Create First Process
        </button>
      </div>
    )
  }

  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Title</th>
          <th>Category</th>
          <th>Layers</th>
          <th>Date</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {processes.map(process => (
          <tr key={process.id}>
            <td><code style={{ fontSize: '0.7rem' }}>{process.id}</code></td>
            <td>{localizedText(process.title)}</td>
            <td>{process.category}</td>
            <td>{process.layers.length} layers</td>
            <td className="col-mono">{process.date}</td>
            <td>
              <button className="admin-btn admin-btn-secondary admin-btn-xs wp-edit-btn" type="button" data-id={process.id} onClick={() => onEdit(process.id)}>
                <i className="fa-solid fa-pen" />
              </button>
              <button className="admin-btn admin-btn-danger admin-btn-xs wp-del-btn" type="button" data-id={process.id} onClick={() => onDelete(process.id)}>
                <i className="fa-solid fa-trash" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
