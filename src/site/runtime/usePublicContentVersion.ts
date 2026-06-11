import { useEffect, useState } from 'react'
import { initPublicContent } from '../../shared/content/publicContent.ts'

export function usePublicContentVersion(): number {
  const [contentVersion, setContentVersion] = useState(0)

  useEffect(() => {
    let active = true

    async function refreshContent(): Promise<void> {
      await initPublicContent()
      if (active) setContentVersion(version => version + 1)
    }

    void refreshContent()
    window.addEventListener('admin-data-changed', refreshContent)

    return () => {
      active = false
      window.removeEventListener('admin-data-changed', refreshContent)
    }
  }, [])

  return contentVersion
}
