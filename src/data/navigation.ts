/**
 * Navigation Data Source
 * ─────────────────────────────────────────────────────────────────────────────
 * This file is the SINGLE SOURCE OF TRUTH for all navigation items.
 * UI components must not hard-code any menu content — read from here only.
 *
 * Structure supports unlimited nesting depth via `children`.
 * Bilingual support: every label has `en` and `zh` fields.
 */

export interface NavLabel {
  en: string;
  zh: string;
}

export interface NavItem {
  /** Unique identifier (used for aria / DOM IDs) */
  id: string;
  /** Displayed text, bilingual */
  label: NavLabel;
  /** Target URL. Omit if the item is a category header only. */
  href?: string;
  /** Open in new tab */
  external?: boolean;
  /** Child items — if present, this node becomes an accordion parent */
  children?: NavItem[];
}

// ─── Menu Data ────────────────────────────────────────────────────────────────

export const navItems: NavItem[] = [
  {
    id: 'home',
    label: { en: 'Home', zh: '主页' },
    href: '/',
  },
  {
    id: 'about',
    label: { en: 'About', zh: '关于我' },
    href: '/about',
  },
  {
    id: 'artworks',
    label: { en: 'My Works', zh: '作品集' },
    href: '/portfolio',
    children: [
      {
        id: 'artworks-illustrations',
        label: { en: 'Illustrations', zh: '插画' },
        href: '/works/illustrations',
      },
      {
        id: 'artworks-3d',
        label: { en: '3D', zh: '3D 作品' },
        href: '/works/3d',
      },
      {
        id: 'artworks-videos',
        label: { en: 'Videos', zh: '视频' },
        href: '/works/videos',
      },
    ],
  },
  {
    id: 'assets',
    label: { en: 'Assets', zh: '资产' },
    href: 'https://menggekkd.gumroad.com/', // 'assets.menggekkd.me' has 404 page
  },
  {
    id: 'oc',
    label: { en: 'OCs', zh: 'OC' },
    href: '/oc', // ‘/oc’ has 404 page
  },
  {
    id: 'commission',
    label: { en: 'Commission', zh: '约稿' },
    href: 'https://vgen.co/mengge_kkd/', // 'commission' has 404 page
  },
  {
    id: 'contact',
    label: { en: 'Contact', zh: '联系我' },
    href: '/contact',
  },
];
