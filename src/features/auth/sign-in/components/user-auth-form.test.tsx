import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, type RenderResult } from 'vitest-browser-react'
import { type Locator, userEvent } from 'vitest/browser'
import { ApiError } from '@/api/errors'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { UserAuthForm } from './user-auth-form'

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
}))

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    login: mocks.login,
  }),
}))

describe('UserAuthForm', () => {
  let screen: RenderResult
  let usernameInput: Locator
  let passwordInput: Locator
  let submitButton: Locator

  beforeEach(async () => {
    vi.clearAllMocks()
    setAppLocale(DEFAULT_LOCALE)
    screen = await render(
      <I18nextProvider i18n={i18n}>
        <UserAuthForm redirectTo='/products' />
      </I18nextProvider>
    )
    usernameInput = screen.getByLabelText('Username')
    passwordInput = screen.getByLabelText('Password')
    submitButton = screen.getByRole('button', { name: 'Sign In' })
  })

  it('renders localized username, password, remember checkbox, and submit button', async () => {
    await expect.element(usernameInput).toBeInTheDocument()
    await expect.element(passwordInput).toBeInTheDocument()
    await expect
      .element(screen.getByLabelText('Remember me'))
      .toBeInTheDocument()
    await expect.element(submitButton).toBeInTheDocument()
  })

  it('shows localized validation errors when submitted empty', async () => {
    await userEvent.click(submitButton)

    await expect
      .element(screen.getByText('Username is required.'))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('Password is required.'))
      .toBeInTheDocument()
    expect(mocks.login).not.toHaveBeenCalled()
  })

  it('submits credentials with remember flag and redirectTo target', async () => {
    mocks.login.mockResolvedValueOnce(undefined)

    await userEvent.fill(usernameInput, 'superadmin')
    await userEvent.fill(passwordInput, 'password')
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(submitButton)

    await vi.waitFor(() => expect(mocks.login).toHaveBeenCalledOnce())
    expect(mocks.login).toHaveBeenCalledWith(
      {
        username: 'superadmin',
        password: 'password',
        remember: true,
      },
      '/products'
    )
  })

  it('maps server 422 validation errors onto form fields', async () => {
    mocks.login.mockRejectedValueOnce(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: {
          username: ['Account is currently deactivated.'],
        },
      })
    )

    await userEvent.fill(usernameInput, 'superadmin')
    await userEvent.fill(passwordInput, 'password')
    await userEvent.click(submitButton)

    await expect
      .element(screen.getByText('Account is currently deactivated.'))
      .toBeInTheDocument()
  })
})
