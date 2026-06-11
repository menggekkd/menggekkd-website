/**
 * Admin Panel — Main Entry Point
 * ─────────────────────────────────────────────────────────────────────────────
 * Not indexed, only accessible via /admin direct URL.
 */

import { createElement } from 'react'
import '../site/styles/variables.css'
import '../site/styles/reset.css'
import '../site/styles/typography.css'
import './styles/admin.css'
import '../site/styles/lightbox.css'
import '../site/styles/works.css'
import '../site/styles/work-process.css'
import { mountReactRoot } from '../shared/react/mountReactRoot.tsx'
import { AdminApp } from './react/AdminApp.tsx'

const root = document.getElementById('admin-root')

if (root) {
  mountReactRoot(root, createElement(AdminApp))
}
