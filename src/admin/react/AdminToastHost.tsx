import { useImperativeHandle, useState, type ReactElement, type Ref } from 'react'
import { flushSync } from 'react-dom'

export type ToastType = 'success' | 'error' | 'info'

interface ToastRecord {
  id: number
  message: string
  type: ToastType
  exiting: boolean
}

export interface AdminToastHostHandle {
  showToast: (message: string, type: ToastType) => void
}

interface AdminToastHostProps {
  ref?: Ref<AdminToastHostHandle>
}

export function AdminToastHost({ ref }: AdminToastHostProps): ReactElement {
  const [toasts, setToasts] = useState<ToastRecord[]>([])

  useImperativeHandle(ref, () => ({
    showToast(message, type) {
      const id = Date.now() + Math.floor(Math.random() * 1000)
      setToasts(value => [...value, { id, message, type, exiting: false }])
      window.setTimeout(() => {
        flushSync(() => {
          setToasts(value => value.map(toast => toast.id === id ? { ...toast, exiting: true } : toast))
        })
      }, 3000)
    },
  }))

  function removeToast(id: number): void {
    setToasts(value => value.filter(toast => toast.id !== id))
  }

  return (
    <div data-react-island="admin-toast" className="admin-toast-container">
      {toasts.map(toast => (
        <div
          className={`admin-toast ${toast.type}${toast.exiting ? ' admin-toast--exit' : ''}`}
          key={toast.id}
          onTransitionEnd={() => flushSync(() => removeToast(toast.id))}
        >
          {toast.message}
        </div>
      ))}
    </div>
  )
}
