import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import '@/styles/index.css'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import {
  EntityCheckboxList,
  type EntityCheckboxItem,
} from '../entity-checkbox-list'
import { FormDialog } from '../form-dialog'
import { SearchableSelect } from '../searchable-select'

const CHECKBOX_ITEMS: EntityCheckboxItem[] = [
  { id: 1, label: 'products.view', description: 'View products' },
  { id: 2, label: 'products.create', description: 'Create products' },
  {
    id: 3,
    label: 'settings.locked',
    description: 'Locked',
    disabled: true,
  },
]

describe('FormDialog, EntityCheckboxList, and SearchableSelect', () => {
  beforeEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it('renders FormDialog in edit mode and view (readOnly) mode correctly', async () => {
    const onSubmit = vi.fn()
    const onOpenChange = vi.fn()

    const { rerender } = await render(
      <I18nextProvider i18n={i18n}>
        <FormDialog
          open
          onOpenChange={onOpenChange}
          title='Edit Product'
          description='Update details'
          onSubmit={onSubmit}
        >
          <p>Form content</p>
        </FormDialog>
      </I18nextProvider>
    )

    await userEvent.click(page.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledOnce()

    await rerender(
      <I18nextProvider i18n={i18n}>
        <FormDialog
          open
          onOpenChange={onOpenChange}
          title='Product Details'
          readOnly
        >
          <p>Detail content</p>
        </FormDialog>
      </I18nextProvider>
    )

    await expect
      .element(page.getByRole('button', { name: 'Save' }))
      .not.toBeInTheDocument()
    await expect
      .element(page.getByRole('button', { name: 'Close' }).first())
      .toBeInTheDocument()
  })

  it('filters and toggles EntityCheckboxList selections while skipping disabled items', async () => {
    function Harness() {
      const [selected, setSelected] = useState<number[]>([1])
      return (
        <EntityCheckboxList
          items={CHECKBOX_ITEMS}
          value={selected}
          onChange={setSelected}
        />
      )
    }

    await render(
      <I18nextProvider i18n={i18n}>
        <Harness />
      </I18nextProvider>
    )

    await expect.element(page.getByText('1 selected')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Select All' }))
    await expect.element(page.getByText('2 selected')).toBeInTheDocument()

    await userEvent.fill(page.getByPlaceholder('Search items...'), 'Create')
    await expect.element(page.getByText('products.create')).toBeInTheDocument()
    await expect
      .element(page.getByText('products.view'))
      .not.toBeInTheDocument()
  })

  it('selects an option in SearchableSelect', async () => {
    const onChange = vi.fn()

    await render(
      <I18nextProvider i18n={i18n}>
        <SearchableSelect
          ariaLabel='Parent menu'
          value='root'
          onChange={onChange}
          options={[
            { value: 'root', label: 'Top Level' },
            { value: '4', label: 'Settings', description: '/settings' },
          ]}
        />
      </I18nextProvider>
    )

    await userEvent.click(page.getByRole('combobox', { name: 'Parent menu' }))
    await userEvent.click(page.getByRole('option', { name: /Settings/i }))
    expect(onChange).toHaveBeenCalledWith('4')
  })

  it('groups EntityCheckboxList items and toggles per group', async () => {
    function GroupedHarness() {
      const [selected, setSelected] = useState<number[]>([])
      return (
        <EntityCheckboxList
          items={[
            {
              id: 1,
              label: 'View Products',
              description: 'products.view',
              group: 'products',
            },
            {
              id: 2,
              label: 'Add Products',
              description: 'products.create',
              group: 'products',
            },
            {
              id: 3,
              label: 'View Dashboard',
              description: 'dashboard.view',
              group: 'dashboard',
            },
          ]}
          value={selected}
          onChange={setSelected}
        />
      )
    }

    await render(
      <I18nextProvider i18n={i18n}>
        <GroupedHarness />
      </I18nextProvider>
    )

    const groupToggles = page.getByRole('button', { name: 'Select Group' })
    await userEvent.click(groupToggles.nth(0))
    await expect.element(page.getByText('2 selected')).toBeInTheDocument()

    await userEvent.fill(page.getByPlaceholder('Search items...'), 'dashboard')
    await expect.element(page.getByText('View Dashboard')).toBeInTheDocument()
    await expect
      .element(page.getByText('View Products'))
      .not.toBeInTheDocument()
  })

  it('keeps SearchableSelect wheel-scrollable inside a modal FormDialog and avoids nested double scroll', async () => {
    const manyOptions = Array.from({ length: 40 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
      description: `desc-${index + 1}`,
    }))

    function ModalSelectHarness() {
      const [val, setVal] = useState('')
      return (
        <FormDialog
          open
          onOpenChange={() => {}}
          title='Modal Select Test'
          scrollBody={false}
        >
          <SearchableSelect
            ariaLabel='Scrollable options'
            value={val}
            onChange={setVal}
            options={manyOptions}
          />
          <EntityCheckboxList
            fillHeight
            items={manyOptions.map((item, idx) => ({
              id: idx + 1,
              label: item.label,
              group: idx < 20 ? 'alpha' : 'beta',
            }))}
            value={[]}
            onChange={() => {}}
          />
        </FormDialog>
      )
    }

    await render(
      <I18nextProvider i18n={i18n}>
        <ModalSelectHarness />
      </I18nextProvider>
    )

    const scrollableInDialog = Array.from(
      document.querySelectorAll('[role="dialog"] *')
    ).filter((el) => {
      const ov = getComputedStyle(el).overflowY
      return ov === 'auto' || ov === 'scroll'
    })
    expect(scrollableInDialog).toHaveLength(1)

    await userEvent.click(
      page.getByRole('combobox', { name: 'Scrollable options' })
    )
    const cmdList = document.querySelector<HTMLElement>(
      '[data-slot="command-list"]'
    )
    expect(cmdList).not.toBeNull()
    expect(cmdList!.scrollHeight).toBeGreaterThan(cmdList!.clientHeight)

    const wheelEvent = new WheelEvent('wheel', {
      deltaY: 120,
      bubbles: true,
      cancelable: true,
    })
    const notCanceled = cmdList!.dispatchEvent(wheelEvent)
    expect(notCanceled).toBe(true)
    expect(wheelEvent.defaultPrevented).toBe(false)

    cmdList!.scrollTop = 100
    expect(cmdList!.scrollTop).toBeGreaterThan(0)
  })
})
