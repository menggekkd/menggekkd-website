import { useRef, useState, type ReactElement } from 'react'
import { ApiError, enableLocalDevAuth, isLocalDevAuthAllowed, login } from '../utils/api.ts'

export interface AuthCallbacks {
  onLoginSuccess: () => void
}

export function AdminAuthIsland({ onLoginSuccess }: AuthCallbacks): ReactElement {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const passwordRef = useRef<HTMLInputElement>(null)
  const canUseDevLogin = isLocalDevAuthAllowed()

  async function submitLogin(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    const password = passwordRef.current?.value.trim() || ''
    if (!password) return

    setIsSubmitting(true)
    setError('')

    try {
      await login(password)
      onLoginSuccess()
    } catch (err) {
      setError(err instanceof ApiError
        ? 'Invalid password. Please try again.'
        : 'Authentication failed. Please try again.')
      if (passwordRef.current) {
        passwordRef.current.value = ''
        passwordRef.current.focus()
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function enterDevMode(): void {
    if (!enableLocalDevAuth()) return
    onLoginSuccess()
  }

  return (
    <div data-react-island="admin-auth" className="admin-login">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-login-brand">
            <i className="fa-solid fa-shield-halved" />
            <span>Admin</span>
          </div>
          <p className="admin-login-sub">MengGe_KKD · Internal Use Only</p>
        </div>
        <div className={`admin-login-error${error ? ' visible' : ''}`} id="login-error">{error}</div>
        <form className="admin-login-form" id="login-form" onSubmit={event => void submitLogin(event)}>
          <div className="admin-input-group">
            <label htmlFor="login-password"><i className="fa-solid fa-lock" /> Password</label>
            <input className="admin-input" type="password" id="login-password" placeholder="Enter admin password" autoFocus ref={passwordRef} />
          </div>
          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            id="login-btn"
            disabled={isSubmitting}
            style={{ width: '100%', padding: '12px 0', fontSize: '0.95rem', justifyContent: 'center' }}
          >
            {isSubmitting ? <span className="admin-spinner" /> : <i className="fa-solid fa-right-to-bracket" />}
            {isSubmitting ? ' Signing in...' : ' Sign In'}
          </button>
        </form>
        {canUseDevLogin ? (
          <button className="admin-btn admin-btn-secondary" id="login-dev-btn" type="button" onClick={enterDevMode} style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}>
            <i className="fa-solid fa-flask" /> Local Dev Access
          </button>
        ) : null}
        <p className="admin-login-hint">Press <kbd>Enter</kbd> to submit</p>
      </div>
    </div>
  )
}
