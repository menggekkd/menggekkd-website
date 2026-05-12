/**
 * Navigation Component — Full-screen Overlay
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads data from `../data/navigation.ts`.
 * Renders a recursive accordion/tree menu inside a glassmorphism overlay.
 *
 * Public API (import these where needed):
 *   toggleNavigation()  — toggle open/closed
 *   openNavigation()    — force open
 *   closeNavigation()   — force close
 *
 * The component self-initialises on import (appends to document.body).
 */

import { navItems, type NavItem } from '../data/navigation.ts';
import { getLang, setLang } from '../data/i18n.ts';

// ─── Navigation Overlay Class ─────────────────────────────────────────────────

class NavigationOverlay {
  private overlay: HTMLElement;
  private isOpen = false;

  constructor() {
    this.overlay = this.buildOverlay();
    document.body.appendChild(this.overlay);

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });

    // Listen for language changes
    window.addEventListener('language-changed', () => {
      this.refresh();
    });
  }

  // ── DOM Builder ─────────────────────────────────────────────────────────────

  private buildOverlay(): HTMLElement {
    const overlay = document.createElement('div');
    overlay.id = 'nav-overlay';
    overlay.className = 'nav-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Navigation menu');
    overlay.setAttribute('aria-hidden', 'true');

    // ── Close button — top-left corner
    const closeBtn = document.createElement('button');
    closeBtn.className = 'nav-close-btn';
    closeBtn.setAttribute('aria-label', 'Close navigation');
    closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    closeBtn.addEventListener('click', () => this.close());

    // ── Menu (scrollable content area)
    const nav = document.createElement('nav');
    nav.className = 'nav-menu-root';
    nav.appendChild(this.renderMenuLevel(navItems, 0));

    // ── Language switcher below nav items ────────────────────────────────
    const langRow = document.createElement('div');
    langRow.className = 'nav-lang-row';

    const enBtn = document.createElement('button');
    enBtn.className = `footer-lang-btn${getLang() === 'en' ? ' active' : ''}`;
    enBtn.textContent = 'EN';
    enBtn.setAttribute('aria-label', 'English');
    enBtn.addEventListener('click', () => {
      setLang('en');
    });

    const zhBtn = document.createElement('button');
    zhBtn.className = `footer-lang-btn${getLang() === 'zh' ? ' active' : ''}`;
    zhBtn.textContent = '中';
    zhBtn.setAttribute('aria-label', '中文');
    zhBtn.addEventListener('click', () => {
      setLang('zh');
    });

    langRow.append(enBtn, zhBtn);

    overlay.appendChild(closeBtn);
    overlay.appendChild(nav);
    overlay.appendChild(langRow);

    return overlay;
  }

  // ── Recursive menu renderer ──────────────────────────────────────────────────

  private renderMenuLevel(items: NavItem[], depth: number): HTMLUListElement {
    const ul = document.createElement('ul');
    ul.className = `nav-list nav-list--d${depth}`;

    items.forEach((item, index) => {
      const li = this.renderItem(item, depth);
      // Top-level items get stagger index for CSS animations
      if (depth === 0) {
        li.style.setProperty('--item-idx', String(index));
      }
      ul.appendChild(li);
    });

    // Store total count for reverse-stagger in exit animation
    if (depth === 0) {
      ul.style.setProperty('--nav-total', String(items.length));
    }

    return ul;
  }

  private renderItem(item: NavItem, depth: number): HTMLLIElement {
    const hasChildren = !!item.children?.length;

    const li = document.createElement('li');
    li.className = 'nav-item' + (hasChildren ? ' nav-item--parent' : '');
    li.dataset.id = item.id;

    // ── Create sublist first so the chevron handler can reference it
    let subList: HTMLUListElement | null = null;
    if (hasChildren && item.children) {
      subList = this.renderMenuLevel(item.children, depth + 1);
      subList.classList.add('nav-sublist');
    }

    // ── Row (label + optional chevron)
    const row = document.createElement('div');
    row.className = 'nav-item-row';

    // Label: anchor if href, span if category-only
    const labelEl: HTMLAnchorElement | HTMLSpanElement = item.href
      ? document.createElement('a')
      : document.createElement('span');

    labelEl.className = 'nav-item-label';
    labelEl.textContent = item.label[getLang()];

    if (item.href && labelEl instanceof HTMLAnchorElement) {
      labelEl.href = item.href;
      if (item.external) {
        labelEl.target = '_blank';
        labelEl.rel = 'noopener noreferrer';
      }
      labelEl.addEventListener('click', () => this.close());
    }

    row.appendChild(labelEl);

    // Chevron button — only for items with children
    if (hasChildren && subList) {
      const chevron = document.createElement('button');
      chevron.className = 'nav-chevron';
      chevron.setAttribute('aria-label', `Expand ${item.label.en}`);
      chevron.setAttribute('aria-expanded', 'false');
      chevron.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';

      chevron.addEventListener('click', () => {
        const expanded = li.classList.toggle('nav-item--expanded');
        chevron.setAttribute('aria-expanded', String(expanded));
        chevron.setAttribute(
          'aria-label',
          `${expanded ? 'Collapse' : 'Expand'} ${item.label.en}`
        );

        if (!subList) return;

        if (expanded) {
          // Expand: 0 → scrollHeight, then release to 'auto'
          subList.style.height = subList.scrollHeight + 'px';
          subList.addEventListener(
            'transitionend',
            () => {
              if (li.classList.contains('nav-item--expanded')) {
                subList!.style.height = 'auto';
              }
            },
            { once: true }
          );
        } else {
          // Collapse: pin to current px height, then animate to 0
          subList.style.height = subList.offsetHeight + 'px';
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              subList!.style.height = '0';
            });
          });
        }
      });

      row.appendChild(chevron);
    }

    li.appendChild(row);
    if (subList) li.appendChild(subList);

    return li;
  }

  // ── Public controls ─────────────────────────────────────────────────────────

  open(): void {
    // Cancel any in-progress close animation
    this.overlay.classList.remove('nav-overlay--closing');
    this.overlay.classList.add('nav-overlay--visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.isOpen = true;
    document.body.style.overflow = 'hidden';
  }

  close(): void {
    this.isOpen = false;
    // Trigger exit animation before hiding
    this.overlay.classList.add('nav-overlay--closing');
    this.overlay.classList.remove('nav-overlay--visible');
    this.overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // Clean up closing class after overlay opacity transition ends
    this.overlay.addEventListener(
      'transitionend',
      () => this.overlay.classList.remove('nav-overlay--closing'),
      { once: true }
    );
  }

  toggle(): void {
    this.isOpen ? this.close() : this.open();
  }

  private refresh(): void {
    if (this.overlay.parentNode) {
      const wasOpen = this.isOpen;
      const newOverlay = this.buildOverlay();
      this.overlay.parentNode.replaceChild(newOverlay, this.overlay);
      this.overlay = newOverlay;
      if (wasOpen) this.open();
    }
  }

  get opened(): boolean {
    return this.isOpen;
  }
}

// ─── Singleton + Public API ───────────────────────────────────────────────────

let _instance: NavigationOverlay | null = null;

function getInstance(): NavigationOverlay {
  if (!_instance) _instance = new NavigationOverlay();
  return _instance;
}

// Initialise immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => getInstance(), { once: true });
} else {
  getInstance();
}

/** Toggle the full-screen navigation overlay open/closed. */
export function toggleNavigation(): void {
  getInstance().toggle();
}

/** Force-open the navigation overlay. */
export function openNavigation(): void {
  getInstance().open();
}

/** Force-close the navigation overlay. */
export function closeNavigation(): void {
  getInstance().close();
}
