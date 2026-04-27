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

// ─── Language helper (placeholder — will hook into i18n module in Task 1.1b) ──
type Lang = 'en' | 'zh';
let currentLang: Lang = 'en';
export function setNavLang(lang: Lang): void {
  currentLang = lang;
}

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

    // Click on the dark backdrop to close
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });

    const panel = document.createElement('div');
    panel.className = 'nav-panel glass-strong';

    // ── Close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'nav-close-btn';
    closeBtn.setAttribute('aria-label', 'Close navigation');
    closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    closeBtn.addEventListener('click', () => this.close());

    // ── Menu
    const nav = document.createElement('nav');
    nav.className = 'nav-menu-root';
    nav.appendChild(this.renderMenuLevel(navItems, 0));

    panel.appendChild(closeBtn);
    panel.appendChild(nav);
    overlay.appendChild(panel);

    return overlay;
  }

  // ── Recursive menu renderer ──────────────────────────────────────────────────

  private renderMenuLevel(items: NavItem[], depth: number): HTMLUListElement {
    const ul = document.createElement('ul');
    ul.className = `nav-list nav-list--d${depth}`;

    items.forEach((item) => {
      ul.appendChild(this.renderItem(item, depth));
    });

    return ul;
  }

  private renderItem(item: NavItem, depth: number): HTMLLIElement {
    const hasChildren = !!item.children?.length;

    const li = document.createElement('li');
    li.className = 'nav-item' + (hasChildren ? ' nav-item--parent' : '');
    li.dataset.id = item.id;

    // ── Row (label + optional chevron)
    const row = document.createElement('div');
    row.className = 'nav-item-row';

    // Label: anchor if href, span if category-only
    const labelEl: HTMLAnchorElement | HTMLSpanElement = item.href
      ? document.createElement('a')
      : document.createElement('span');

    labelEl.className = 'nav-item-label';
    labelEl.textContent = item.label[currentLang];

    if (item.href && labelEl instanceof HTMLAnchorElement) {
      labelEl.href = item.href;
      if (item.external) {
        labelEl.target = '_blank';
        labelEl.rel = 'noopener noreferrer';
      }
      // Close nav after navigation
      labelEl.addEventListener('click', () => this.close());
    }

    row.appendChild(labelEl);

    // Chevron button — only for items with children
    if (hasChildren) {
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
      });

      row.appendChild(chevron);
    }

    li.appendChild(row);

    // ── Recursive child list
    if (hasChildren && item.children) {
      const subList = this.renderMenuLevel(item.children, depth + 1);
      subList.classList.add('nav-sublist');
      li.appendChild(subList);
    }

    return li;
  }

  // ── Public controls ─────────────────────────────────────────────────────────

  open(): void {
    this.isOpen = true;
    this.overlay.classList.add('nav-overlay--visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  close(): void {
    this.isOpen = false;
    this.overlay.classList.remove('nav-overlay--visible');
    this.overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  toggle(): void {
    this.isOpen ? this.close() : this.open();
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
