/**
 * AdminAuth — Login component
 * Simple password authentication with client-side SHA-256 fallback.
 */

import { login, ApiError } from '../utils/api.ts'

export interface AuthCallbacks {
  onLoginSuccess: () => void
}

export function renderLoginPage(root: HTMLElement, callbacks: AuthCallbacks): void {
  root.innerHTML = ''

  const wrapper = document.createElement('div')
  wrapper.className = 'admin-login'

  const card = document.createElement('div')
  card.className = 'admin-login-card'

  card.innerHTML = `
    <div class="admin-login-header">
      <div class="admin-login-brand">
        <i class="fa-solid fa-shield-halved"></i>
        <span>Admin</span>
      </div>
      <p class="admin-login-sub">MengGe_KKD · Internal Use Only</p>
    </div>
    <div class="admin-login-error" id="login-error"></div>
    <form class="admin-login-form" id="login-form">
      <div class="admin-input-group">
        <label><i class="fa-solid fa-lock"></i> Password</label>
        <input class="admin-input" type="password" id="login-password" placeholder="Enter admin password" autofocus />
      </div>
      <button type="submit" class="admin-btn admin-btn-primary" id="login-btn" style="width:100%;padding:12px 0;font-size:0.95rem;justify-content:center">
        <i class="fa-solid fa-right-to-bracket"></i> Sign In
      </button>
    </form>
    <p class="admin-login-hint">Press <kbd>Enter</kbd> to submit</p>`

  wrapper.appendChild(card)
  root.appendChild(wrapper)

  const form = document.getElementById('login-form')!
  const passwordInput = document.getElementById('login-password') as HTMLInputElement
  const loginBtn = document.getElementById('login-btn') as HTMLButtonElement
  const errorEl = document.getElementById('login-error')!

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const password = passwordInput.value.trim()
    if (!password) return

    loginBtn.disabled = true
    loginBtn.innerHTML = '<span class="admin-spinner"></span> Signing in...'
    errorEl.className = 'admin-login-error'

    try {
      await login(password)
      callbacks.onLoginSuccess()
    } catch (err) {
      errorEl.textContent = err instanceof ApiError
        ? 'Invalid password. Please try again.'
        : 'Authentication failed. Please try again.'
      errorEl.className = 'admin-login-error visible'
      passwordInput.value = ''
      passwordInput.focus()
    } finally {
      loginBtn.disabled = false
      loginBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In'
    }
  })
}
