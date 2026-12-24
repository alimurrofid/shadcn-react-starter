import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  CreateMenuRequest,
  MenuNode,
  UpdateMenuRequest,
} from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeleteMenus,
  createMenu,
  deleteMenu,
  reorderMenus,
  updateMenu,
} from '@/api/services/menus'
import { refreshAuthContextSafely, useAuthStore } from '@/stores/auth-store'
import { handleServerError } from '@/lib/handle-server-error'
import { useResourceMutations } from '@/hooks/use-resource-mutations'

export function useMenuMutations() {
  const { t } = useTranslation('settings')
  const refreshMe = useAuthStore((state) => state.refreshMe)

  return useResourceMutations<MenuNode, CreateMenuRequest, UpdateMenuRequest>({
    create: createMenu,
    update: updateMenu,
    remove: deleteMenu,
    bulkRemove: bulkDeleteMenus,
    invalidateKeys: [queryKeys.menus.all],
    messages: {
      created: t('menus.toast.created'),
      updated: t('menus.toast.updated'),
      deleted: t('menus.toast.deleted'),
      bulkDeleted: (count) => t('menus.toast.bulkDeleted', { count }),
    },
    afterInvalidate: () => refreshAuthContextSafely(refreshMe, 'menus'),
  })
}

export function useReorderMenus() {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()
  const refreshMe = useAuthStore((state) => state.refreshMe)

  return useMutation({
    mutationFn: async (
      groups: Array<Array<{ id: number; sort_order: number }>>
    ) => {
      for (const items of groups) {
        if (items.length > 0) {
          await reorderMenus(items)
        }
      }
    },
    onSuccess: async () => {
      toast.success(t('menus.toast.reordered'))
      await queryClient.invalidateQueries({ queryKey: queryKeys.menus.all })
      await refreshAuthContextSafely(refreshMe, 'menus-reorder')
    },
    onError: (error) => {
      handleServerError(error)
    },
  })
}
