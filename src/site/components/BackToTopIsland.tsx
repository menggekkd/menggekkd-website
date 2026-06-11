import { useEffect, useState, type ReactElement } from 'react'
import { backToTopConfig } from '../../data/back-to-top.ts'

function isPastScrollThreshold(): boolean {
  return window.scrollY > backToTopConfig.scrollThreshold
}

export function BackToTopIsland(): ReactElement {
  const [isVisible, setIsVisible] = useState(isPastScrollThreshold)

  useEffect(() => {
    const checkScroll = () => {
      setIsVisible(isPastScrollThreshold())
    }

    checkScroll()
    window.addEventListener('scroll', checkScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', checkScroll)
    }
  }, [])

  return (
    <button
      className={`back-to-top-btn${isVisible ? ' visible' : ''}`}
      type="button"
      aria-label="Back to top"
      style={{ zIndex: backToTopConfig.zIndex }}
      onClick={() => {
        window.scrollTo({
          top: 0,
          behavior: 'smooth',
        })
      }}
    >
      <i className={backToTopConfig.iconClass} aria-hidden="true" />
    </button>
  )
}
