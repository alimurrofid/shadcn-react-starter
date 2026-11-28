import type { SubmitEvent } from 'react'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { ConfirmDialog } from './confirm-dialog'

describe('ConfirmDialog', () => {
  beforeEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it('renders localized default buttons when no button text props are passed', async () => {
    const { getByRole, getByText } = await render(
      <I18nextProvider i18n={i18n}>
        <ConfirmDialog
          open
          onOpenChange={vi.fn()}
          title='Hapus data'
          desc='Tindakan ini tidak dapat dibatalkan.'
          handleConfirm={vi.fn()}
        />
      </I18nextProvider>
    )

    await expect
      .element(getByRole('heading', { name: 'Hapus data' }))
      .toBeInTheDocument()
    await expect
      .element(getByText('Tindakan ini tidak dapat dibatalkan.'))
      .toBeInTheDocument()
    await expect
      .element(getByRole('button', { name: 'Batal' }))
      .toBeInTheDocument()
    await expect
      .element(getByRole('button', { name: 'Konfirmasi' }))
      .toBeInTheDocument()
  })

  it('calls handleConfirm when confirm button is clicked', async () => {
    const handleConfirm = vi.fn()
    const { getByRole } = await render(
      <I18nextProvider i18n={i18n}>
        <ConfirmDialog
          open
          onOpenChange={vi.fn()}
          title='Sign out'
          desc='Are you sure?'
          confirmText='Sign out'
          handleConfirm={handleConfirm}
        />
      </I18nextProvider>
    )

    await userEvent.click(getByRole('button', { name: 'Sign out' }))
    expect(handleConfirm).toHaveBeenCalledOnce()
  })

  it('disables buttons according to disabled and isLoading flags', async () => {
    const handleConfirm = vi.fn()
    const { getByRole } = await render(
      <I18nextProvider i18n={i18n}>
        <ConfirmDialog
          open
          onOpenChange={vi.fn()}
          title='Loading'
          desc='...'
          isLoading
          handleConfirm={handleConfirm}
        />
      </I18nextProvider>
    )

    await expect.element(getByRole('button', { name: 'Batal' })).toBeDisabled()
    await expect
      .element(getByRole('button', { name: 'Konfirmasi' }))
      .toBeDisabled()
  })

  it('submits the associated form when confirm is clicked or Enter pressed', async () => {
    const handleFormSubmit = vi.fn((e: SubmitEvent<HTMLFormElement>) => {
      e.preventDefault()
    })

    const { getByRole, getByPlaceholder } = await render(
      <I18nextProvider i18n={i18n}>
        <ConfirmDialog
          open
          onOpenChange={vi.fn()}
          title='Delete'
          form='users-delete-form'
          desc={
            <form
              id='users-delete-form'
              onSubmit={handleFormSubmit}
              className='space-y-4'
            >
              <input type='text' name='username' placeholder='username' />
            </form>
          }
          confirmText='Delete'
          destructive
        />
      </I18nextProvider>
    )

    await userEvent.fill(getByPlaceholder('username'), 'test')
    await userEvent.keyboard('{Enter}')
    expect(handleFormSubmit).toHaveBeenCalledTimes(1)

    await userEvent.click(getByRole('button', { name: 'Delete' }))
    expect(handleFormSubmit).toHaveBeenCalledTimes(2)
  })
})
