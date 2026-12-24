import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { ResourceListPage } from './resource-list-page'

describe('ResourceListPage', () => {
  it('shows inline error alert with Retry button when isError and hasData are both true', async () => {
    const onRetry = vi.fn()

    await render(
      <ResourceListPage
        title='Users'
        description='Manage users'
        canView
        noPermissionMessage='No permission'
        isError
        hasData
        errorTitle='Refresh failed'
        errorDescription='Could not reload rows.'
        retryLabel='Retry'
        isFetching={false}
        onRetry={onRetry}
      >
        <div>Stale Table Data</div>
      </ResourceListPage>
    )

    await expect.element(page.getByText('Stale Table Data')).toBeInTheDocument()
    await expect.element(page.getByRole('alert')).toBeInTheDocument()
    await expect.element(page.getByText('Refresh failed')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
