/**
 * Admin Panel — Main Entry Point
 * ─────────────────────────────────────────────────────────────────────────────
 * Not indexed, only accessible via /admin direct URL.
 */

import { createElement } from 'react'
import '../styles/variables.css'
import '../styles/reset.css'
import '../styles/typography.css'
import './styles/admin.css'
import '../styles/lightbox.css'
import '../styles/works.css'
import '../styles/work-process.css'
import { mountReactRoot } from '../shared/react/mountReactRoot.tsx'
import { AdminApp } from './react/AdminApp.tsx'

const root = document.getElementById('admin-root')

if (root) {
  mountReactRoot(root, createElement(AdminApp))
}
