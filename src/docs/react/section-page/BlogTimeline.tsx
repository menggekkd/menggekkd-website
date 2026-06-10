import { type ReactElement, useEffect } from 'react'

export function BlogTimeline({ years }: { years: string[] }): ReactElement {
  useEffect(() => {
    const updateActive = (): void => {
      const items = document.querySelectorAll<HTMLElement>('.dp-timeline-item')
      const sections = document.querySelectorAll<HTMLElement>('.dp-blog-year')
      let activeYear = ''
      for (const section of sections) {
        const rect = section.getBoundingClientRect()
        if (rect.top <= window.innerHeight * 0.4) {
          activeYear = section.id.replace('blog-y-', '')
        }
      }
      items.forEach(item => {
        item.classList.toggle('is-active', item.dataset.year === activeYear)
      })
    }

    window.addEventListener('scroll', updateActive, { passive: true })
    updateActive()
    return () => window.removeEventListener('scroll', updateActive)
  }, [years])

  function handleClick(year: string): void {
    document.getElementById(`blog-y-${year}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav className="dp-timeline" id="dp-timeline">
      <div className="dp-timeline-track">
        {years.map(year => (
          <a
            href={`#blog-y-${year}`}
            className="dp-timeline-item"
            data-year={year}
            key={year}
            onClick={event => {
              event.preventDefault()
              handleClick(year)
            }}
          >
            <span className="dp-timeline-dot" />
            <span className="dp-timeline-label">{year}</span>
          </a>
        ))}
      </div>
    </nav>
  )
}
