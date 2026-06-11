import { useState, type ReactElement } from 'react'
import avatarSrc from '../../assets/icons/profile/PFP_MengGeKKD.webp'
import { i18n } from '../../data/i18n.ts'
import { navItems, type NavItem } from '../../data/navigation.ts'
import { useLang } from '../runtime/useLang.ts'
import { getPlatformIcon } from '../../utils/platform.ts'
import { toggleNavigation } from './Navigation.ts'

export function HeaderIsland(): ReactElement {
  const lang = useLang()
  const dict = i18n[lang]
  const [avatarFailed, setAvatarFailed] = useState(false)

  return (
    <div className="header-inner">
      <a className={`header-avatar${avatarFailed ? ' header-avatar--icon' : ''}`} href="/" aria-label="Home">
        {avatarFailed ? (
          <i className="fa-solid fa-user-astronaut" aria-hidden="true" />
        ) : (
          <img
            className="header-avatar-img"
            src={avatarSrc}
            alt="MenggeKKD"
            onError={() => setAvatarFailed(true)}
          />
        )}
      </a>

      <nav className="header-nav" aria-label="Main navigation">
        {navItems.map(item => (
          <HeaderNavItem item={item} lang={lang} key={item.id} />
        ))}
      </nav>

      <button
        id="header-nav-toggle"
        className="header-nav-toggle"
        type="button"
        aria-label={dict.header.openNav}
        onClick={toggleNavigation}
      >
        <i className="fa-solid fa-bars" aria-hidden="true" />
      </button>

      <div className="header-right">
        {dict.social.map(link => (
          <a
            className="header-social-link"
            href={link.href}
            key={link.id}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
          >
            <i className={getPlatformIcon(link.href)} aria-hidden="true" />
          </a>
        ))}

        <a
          className="header-support-btn"
          href={dict.header.supportHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={dict.header.support}
        >
          <i className={lang === 'zh' ? 'fa-solid fa-bolt-lightning' : 'fa-solid fa-heart'} aria-hidden="true" />
          <span>{dict.header.support}</span>
        </a>
      </div>
    </div>
  )
}

interface HeaderNavItemProps {
  item: NavItem
  lang: 'en' | 'zh'
}

function HeaderNavItem({ item, lang }: HeaderNavItemProps): ReactElement {
  const hasChildren = Boolean(item.children?.length)

  return (
    <div className={`header-nav-item${hasChildren ? ' header-nav-item--has-dropdown' : ''}`}>
      <a className="header-nav-link" href={item.href ?? '#'}>
        <span>{item.label[lang]}</span>
        {hasChildren ? <i className="fa-solid fa-chevron-down header-nav-chevron" aria-hidden="true" /> : null}
      </a>

      {hasChildren && item.children ? (
        <div className="header-dropdown" aria-hidden="true">
          {item.children.map(child => (
            <a className="header-dropdown-item" href={child.href ?? '#'} key={child.id}>
              {child.label[lang]}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  )
}
