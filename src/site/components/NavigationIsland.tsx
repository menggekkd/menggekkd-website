import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react'
import { navItems, type NavItem } from '../../data/navigation.ts'
import { setLang, type Lang } from '../../data/i18n.ts'
import { useLang } from '../runtime/useLang.ts'

interface NavigationIslandProps {
  onClose: () => void
}

const LANGUAGE_OPTIONS: Array<{ lang: Lang; label: string; ariaLabel: string }> = [
  { lang: 'en', label: 'EN', ariaLabel: 'English' },
  { lang: 'zh', label: '中', ariaLabel: '中文' },
]

export function NavigationIsland({ onClose }: NavigationIslandProps): ReactElement {
  const lang = useLang()

  return (
    <>
      <button className="nav-close-btn" type="button" aria-label="Close navigation" onClick={onClose}>
        <i className="fa-solid fa-xmark" aria-hidden="true" />
      </button>

      <nav className="nav-menu-root">
        <NavigationList depth={0} items={navItems} lang={lang} onClose={onClose} />
      </nav>

      <div className="nav-lang-row">
        {LANGUAGE_OPTIONS.map(option => (
          <button
            className={`footer-lang-btn${lang === option.lang ? ' active' : ''}`}
            type="button"
            key={option.lang}
            aria-label={option.ariaLabel}
            onClick={() => setLang(option.lang)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  )
}

interface NavigationListProps {
  depth: number
  items: NavItem[]
  lang: Lang
  onClose: () => void
}

function NavigationList({ depth, items, lang, onClose }: NavigationListProps): ReactElement {
  const style = depth === 0
    ? ({ '--nav-total': String(items.length) } as CSSProperties)
    : undefined

  return (
    <ul className={`nav-list nav-list--d${depth}`} style={style}>
      {items.map((item, index) => (
        <NavigationItem
          depth={depth}
          index={index}
          item={item}
          key={item.id}
          lang={lang}
          onClose={onClose}
        />
      ))}
    </ul>
  )
}

interface NavigationItemProps {
  depth: number
  index: number
  item: NavItem
  lang: Lang
  onClose: () => void
}

function NavigationItem({ depth, index, item, lang, onClose }: NavigationItemProps): ReactElement {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = Boolean(item.children?.length)
  const itemStyle = depth === 0
    ? ({ '--item-idx': String(index) } as CSSProperties)
    : undefined

  const label = item.label[lang]

  return (
    <li
      className={`nav-item${hasChildren ? ' nav-item--parent' : ''}${expanded ? ' nav-item--expanded' : ''}`}
      data-id={item.id}
      style={itemStyle}
    >
      <div className="nav-item-row">
        {item.href ? (
          <a
            className="nav-item-label"
            href={item.href}
            target={item.external ? '_blank' : undefined}
            rel={item.external ? 'noopener noreferrer' : undefined}
            onClick={onClose}
          >
            {label}
          </a>
        ) : (
          <span className="nav-item-label">{label}</span>
        )}

        {hasChildren ? (
          <button
            className="nav-chevron"
            type="button"
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${item.label.en}`}
            aria-expanded={expanded}
            onClick={() => setExpanded(current => !current)}
          >
            <i className="fa-solid fa-chevron-right" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {hasChildren && item.children ? (
        <CollapsibleSublist expanded={expanded}>
          <NavigationList depth={depth + 1} items={item.children} lang={lang} onClose={onClose} />
        </CollapsibleSublist>
      ) : null}
    </li>
  )
}

interface CollapsibleSublistProps {
  children: ReactElement
  expanded: boolean
}

function CollapsibleSublist({ children, expanded }: CollapsibleSublistProps): ReactElement {
  const sublistRef = useRef<HTMLDivElement>(null)
  const previousExpanded = useRef(expanded)
  const [height, setHeight] = useState('0px')

  useLayoutEffect(() => {
    const sublist = sublistRef.current
    if (!sublist) return undefined

    if (expanded) {
      setHeight(`${sublist.scrollHeight}px`)

      const handleTransitionEnd = () => {
        if (sublistRef.current && expanded) {
          setHeight('auto')
        }
      }

      sublist.addEventListener('transitionend', handleTransitionEnd, { once: true })

      return () => {
        sublist.removeEventListener('transitionend', handleTransitionEnd)
      }
    }

    if (previousExpanded.current) {
      setHeight(`${sublist.offsetHeight}px`)
      const firstFrame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setHeight('0px'))
      })

      return () => {
        cancelAnimationFrame(firstFrame)
      }
    }

    setHeight('0px')
    return undefined
  }, [expanded])

  useLayoutEffect(() => {
    previousExpanded.current = expanded
  }, [expanded])

  return (
    <div className="nav-sublist" ref={sublistRef} style={{ height }}>
      {children}
    </div>
  )
}
