import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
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
  { id: 1, label: 'products.view', description: 'Melihat produk' },
  { id: 2, label: 'products.create', description: 'Membuat produk' },
  {
    id: 3,
    label: 'settings.locked',
    description: 'Terkunci',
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
          title='Edit Produk'
          description='Perbarui data'
          onSubmit={onSubmit}
        >
          <p>Isi form</p>
        </FormDialog>
      </I18nextProvider>
    )

    await userEvent.click(page.getByRole('button', { name: 'Simpan' }))
    expect(onSubmit).toHaveBeenCalledOnce()

    await rerender(
      <I18nextProvider i18n={i18n}>
        <FormDialog
          open
          onOpenChange={onOpenChange}
          title='Detail Produk'
          readOnly
        >
          <p>Isi detail</p>
        </FormDialog>
      </I18nextProvider>
    )

    await expect
      .element(page.getByRole('button', { name: 'Simpan' }))
      .not.toBeInTheDocument()
    await expect
      .element(page.getByRole('button', { name: 'Tutup' }))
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

    await expect.element(page.getByText('1 dipilih')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Pilih Semua' }))
    await expect.element(page.getByText('2 dipilih')).toBeInTheDocument()

    await userEvent.fill(page.getByPlaceholder('Cari item...'), 'Membuat')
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
            { value: 'root', label: 'Level Atas' },
            { value: '4', label: 'Pengaturan', description: '/settings' },
          ]}
        />
      </I18nextProvider>
    )

    await userEvent.click(page.getByRole('combobox', { name: 'Parent menu' }))
    await userEvent.click(page.getByRole('option', { name: /Pengaturan/i }))
    expect(onChange).toHaveBeenCalledWith('4')
  })
})
