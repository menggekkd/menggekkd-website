import { useEffect } from 'react'
import { updateSEO, type SEOProps } from '../../utils/seo.ts'

export type { SEOProps } from '../../utils/seo.ts'

export function useSeo(props: SEOProps = {}): void {
  const { title, description, canonicalPath, type, image } = props

  useEffect(() => {
    updateSEO({ title, description, canonicalPath, type, image })
  }, [title, description, canonicalPath, type, image])
}

export function SeoEffect(props: SEOProps): null {
  useSeo(props)

  return null
}
