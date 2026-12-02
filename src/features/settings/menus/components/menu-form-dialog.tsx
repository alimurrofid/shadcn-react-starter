import { type FormEvent, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  CreateMenuRequest,
  MenuNode,
  Permission,
  UpdateMenuRequest,
} from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import {
  type MenuFormValues,
  createMenuFormSchema,
  toCreateMenuPayload,
  toMenuFormValues,
  toUpdateMenuPayload,
} from '@/validators/menu'
import { getErrorMessage } from '@/lib/error-message'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import { findMenuDescendantIds, flattenMenuOptions } from '@/lib/menu-tree'
import {
  NAVIGATION_ICON_NAMES,
  getNavigationIcon,
} from '@/lib/navigation-icons'
import type { ResourceMutations } from '@/hooks/use-resource-mutations'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormDialog } from '@/components/form-dialog'
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '@/components/searchable-select'

interface MenuFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: FormDialogMode
  menu?: MenuNode | null
  menus: MenuNode[]
  permissions: Permission[]
  mutations: ResourceMutations<
    MenuNode,
    CreateMenuRequest,
    UpdateMenuRequest,
    number
  >
}

function findMenuById(nodes: readonly MenuNode[], id: number): MenuNode | null {
  for (const node of nodes) {
    if (node.m_menus_id === id) return node
    const found = findMenuById(node.children ?? [], id)
    if (found) return found
  }
  return null
}

function getNextSortOrder(
  nodes: readonly MenuNode[],
  parentId: string
): string {
  if (parentId === 'root' || !parentId) {
    return String(Math.max(0, ...nodes.map((item) => item.sort_order ?? 0)) + 1)
  }
  const parent = findMenuById(nodes, Number(parentId))
  return String(
    Math.max(
      0,
      ...(parent?.children ?? []).map((item) => item.sort_order ?? 0)
    ) + 1
  )
}

export function MenuFormDialog({
  open,
  onOpenChange,
  mode,
  menu,
  menus,
  permissions,
  mutations,
}: MenuFormDialogProps) {
  const { t } = useTranslation('settings')
  const menusRef = useRef(menus)
  useEffect(() => {
    menusRef.current = menus
  }, [menus])
  const isView = mode === 'view'

  const form = useForm<MenuFormValues>({
    resolver: zodResolver(createMenuFormSchema(t)),
    defaultValues: toMenuFormValues(menu),
  })

  const { isSubmitting } = form.formState
  const generalError = form.formState.errors.root?.message ?? ''
  const isMutating = mutations.create.isPending || mutations.update.isPending
  const disabled = isView || isSubmitting || isMutating

  useEffect(() => {
    if (!open) return
    const nextValues = toMenuFormValues(mode === 'create' ? null : menu)
    if (mode === 'create') {
      nextValues.sort_order = getNextSortOrder(
        menusRef.current,
        nextValues.parent_id
      )
    }
    form.reset(nextValues)
    // Reset only when the dialog opens or the target record changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, mode, open, menu?.m_menus_id])

  const parentOptions = useMemo(() => {
    const excluded = menu
      ? new Set([
          menu.m_menus_id,
          ...findMenuDescendantIds(menus, menu.m_menus_id),
        ])
      : new Set<number>()
    return flattenMenuOptions(menus).filter(
      (option) => !excluded.has(option.id)
    )
  }, [menu, menus])

  const parentSelectOptions = useMemo<SearchableSelectOption[]>(
    () => [
      {
        value: 'root',
        label: t('menus.form.parentNone'),
      },
      ...parentOptions.map((option) => ({
        value: String(option.id),
        label: `${'— '.repeat(option.depth)}${option.label}`,
        description: option.code,
      })),
    ],
    [parentOptions, t]
  )

  const iconOptions = useMemo<SearchableSelectOption[]>(
    () => [
      { value: '', label: t('menus.form.iconPlaceholder') },
      ...NAVIGATION_ICON_NAMES.map((name) => ({
        value: name,
        label: name,
        icon: getNavigationIcon(name),
      })),
    ],
    [t]
  )

  const permissionSelectOptions = useMemo<SearchableSelectOption[]>(
    () =>
      permissions
        .filter(
          (permission) =>
            permission.is_active ||
            permission.m_permissions_id === menu?.permission_id
        )
        .map((permission) => ({
          value: String(permission.m_permissions_id),
          label: permission.code,
          description: permission.name,
        })),
    [menu?.permission_id, permissions]
  )

  const title =
    mode === 'create'
      ? t('menus.createTitle')
      : mode === 'edit'
        ? t('menus.editTitle')
        : t('menus.detailTitle')

  const description = isView
    ? t('menus.formDescriptionView')
    : t('menus.formDescriptionEdit')

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (isView) {
      event.preventDefault()
      return
    }

    const formElement = event.currentTarget
    form.clearErrors('root')
    void form.handleSubmit(
      async (values) => {
        try {
          if (mode === 'create') {
            await mutations.create.mutateAsync(toCreateMenuPayload(values, t))
          } else {
            if (!menu) {
              form.setError('root', {
                type: 'server',
                message: t('menus.toast.missingTarget'),
              })
              return
            }
            await mutations.update.mutateAsync({
              id: menu.m_menus_id,
              payload: toUpdateMenuPayload(values, t),
            })
          }
          onOpenChange(false)
        } catch (err) {
          const mapped = applyFormApiError(err, form)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          form.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('menus.toast.saveError')),
          })
        }
      },
      () => {
        requestAnimationFrame(() => focusFirstInvalidField(formElement))
      }
    )(event)
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      formId='menu-form'
      submitLabel={
        mode === 'create'
          ? t('menus.form.saveCreate')
          : t('menus.form.saveEdit')
      }
      submitting={isSubmitting || isMutating}
      readOnly={isView}
      size='lg'
    >
      <Form {...form}>
        <form
          id='menu-form'
          noValidate
          onSubmit={handleFormSubmit}
          className='grid gap-4 sm:grid-cols-2'
        >
          {generalError && (
            <div
              role='alert'
              className='rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2'
            >
              {generalError}
            </div>
          )}

          <FormField
            control={form.control}
            name='code'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('menus.form.codeLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('menus.form.codePlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('menus.form.nameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('menus.form.namePlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='url'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('menus.form.urlLabel')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('menus.form.urlPlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='icon'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('menus.form.iconLabel')}</FormLabel>
                <FormControl>
                  <SearchableSelect
                    ariaLabel={t('menus.form.iconLabel')}
                    value={field.value}
                    onChange={field.onChange}
                    options={iconOptions}
                    disabled={disabled}
                    placeholder={t('menus.form.iconPlaceholder')}
                    searchPlaceholder={t('menus.form.iconSearch')}
                    emptyText={t('menus.form.iconEmpty')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='parent_id'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('menus.form.parentLabel')}</FormLabel>
                <FormControl>
                  <SearchableSelect
                    ariaLabel={t('menus.form.parentLabel')}
                    value={field.value}
                    onChange={(nextParentId) => {
                      field.onChange(nextParentId)
                      if (mode === 'create') {
                        form.setValue(
                          'sort_order',
                          getNextSortOrder(menus, nextParentId)
                        )
                      }
                    }}
                    options={parentSelectOptions}
                    disabled={disabled}
                    placeholder={t('menus.form.parentPlaceholder')}
                    searchPlaceholder={t('menus.form.parentSearch')}
                    emptyText={t('menus.form.parentEmpty')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='permission_id'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('menus.form.permissionLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <SearchableSelect
                    ariaLabel={t('menus.form.permissionLabel')}
                    value={field.value}
                    onChange={field.onChange}
                    options={permissionSelectOptions}
                    disabled={disabled}
                    placeholder={t('menus.form.permissionPlaceholder')}
                    searchPlaceholder={t('menus.form.permissionSearch')}
                    emptyText={t('menus.form.permissionEmpty')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='sort_order'
            render={({ field }) => (
              <FormItem className='sm:col-span-2'>
                <FormLabel>
                  {t('menus.form.sortOrderLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type='number'
                    min={0}
                    step={1}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='is_active'
            render={({ field }) => (
              <FormItem className='flex flex-row items-center gap-3 pt-1 sm:col-span-2'>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={disabled}
                  />
                </FormControl>
                <FormLabel className='cursor-pointer text-sm font-medium'>
                  {field.value
                    ? t('menus.form.activeText')
                    : t('menus.form.inactiveText')}
                </FormLabel>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormDialog>
  )
}
