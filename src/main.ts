// Entry point — menggekkd personal website
import './style.css'
import { toggleNavigation } from './components/Navigation.ts'

// ── Bind test button ──────────────────────────────────────────────────────
const testBtn = document.getElementById('test-nav-btn')
testBtn?.addEventListener('click', toggleNavigation)