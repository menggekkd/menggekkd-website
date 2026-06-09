// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../utils/api.ts'
import { renderLoginPage } from './AdminAuth.ts'

const apiMocks = vi.hoisted(() => ({
  enableLocalDevAuth: vi.fn(() => true),
  isLocalDevAuthAllowed: vi.fn(() => true),
  login: vi.fn(async () => 'token'),
}))

vi.mock('../utils/api.ts', async importOriginal => {
  const original = await importOriginal<typeof import('../utils/api.ts')>()
  return {
    ...original,
    enableLocalDevAuth: apiMocks.enableLocalDevAuth,
    isLocalDevAuthAllowed: apiMocks.isLocalDevAuthAllowed,
    login: apiMocks.login,
  }
})

function submit(form: Element | null): void {
  expect(form).toBeInstanceOf(HTMLFormElement)
  form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}

function setPassword(value: string): void {
  const input = document.querySelector<HTMLInputElement>('#login-password')
  expect(input).toBeInstanceOf(HTMLInputElement)
  input!.value = value
  input!.dispatchEvent(new Event('input', { bubbles: true }))
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 10))
  }

  expect(predicate()).toBe(true)
}

describe('renderLoginPage React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    apiMocks.enableLocalDevAuth.mockReset()
    apiMocks.enableLocalDevAuth.mockReturnValue(true)
    apiMocks.isLocalDevAuthAllowed.mockReset()
    apiMocks.isLocalDevAuthAllowed.mockReturnValue(true)
    apiMocks.login.mockReset()
    apiMocks.login.mockResolvedValue('token')
  })

  it('mounts the login page as a React island through the existing renderer contract', () => {
    const root = document.createElement('section')
    const onLoginSuccess = vi.fn()
    document.body.appendChild(root)

    renderLoginPage(root, { onLoginSuccess })

    expect(root.querySelector('[data-react-island="admin-auth"]')).toBeInstanceOf(HTMLElement)
    expect(root.textContent).toContain('Admin')
    expect(root.textContent).toContain('Internal Use Only')
    expect(root.querySelector('#login-password')).toBeInstanceOf(HTMLInputElement)
  })

  it('submits the password and calls the success callback', async () => {
    const root = document.createElement('section')
    const onLoginSuccess = vi.fn()
    document.body.appendChild(root)

    renderLoginPage(root, { onLoginSuccess })
    setPassword('secret-pass')
    submit(root.querySelector('#login-form'))
    await waitFor(() => onLoginSuccess.mock.calls.length === 1)

    expect(apiMocks.login).toHaveBeenCalledWith('secret-pass')
    expect(root.querySelector<HTMLButtonElement>('#login-btn')?.disabled).toBe(false)
  })

  it('allows local dev access without sending a password to the auth API', async () => {
    const root = document.createElement('section')
    const onLoginSuccess = vi.fn()
    document.body.appendChild(root)

    renderLoginPage(root, { onLoginSuccess })
    const devButton = root.querySelector<HTMLButtonElement>('#login-dev-btn')
    expect(devButton).toBeInstanceOf(HTMLButtonElement)
    devButton!.click()
    await waitFor(() => onLoginSuccess.mock.calls.length === 1)

    expect(apiMocks.login).not.toHaveBeenCalled()
    expect(apiMocks.enableLocalDevAuth).toHaveBeenCalledOnce()
  })

  it('does not show local dev access when the auth helper disallows it', () => {
    const root = document.createElement('section')
    const onLoginSuccess = vi.fn()
    apiMocks.isLocalDevAuthAllowed.mockReturnValue(false)
    document.body.appendChild(root)

    renderLoginPage(root, { onLoginSuccess })

    expect(root.querySelector('#login-dev-btn')).toBeNull()
  })

  it('shows an authentication error without calling the success callback', async () => {
    const root = document.createElement('section')
    const onLoginSuccess = vi.fn()
    document.body.appendChild(root)
    apiMocks.login.mockRejectedValue(new ApiError(401, 'Invalid password'))

    renderLoginPage(root, { onLoginSuccess })
    setPassword('bad-pass')
    submit(root.querySelector('#login-form'))
    await waitFor(() => root.textContent?.includes('Invalid password. Please try again.') ?? false)

    expect(onLoginSuccess).not.toHaveBeenCalled()
    expect(document.querySelector<HTMLInputElement>('#login-password')?.value).toBe('')
  })
})
