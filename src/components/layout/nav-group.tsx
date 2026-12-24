import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { SidebarNavNode } from '@/lib/menu-tree'
import { cn } from '@/lib/utils'
import type { MenuMode } from '@/constants/themes'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { DynamicLink } from '@/components/navigation/dynamic-link'

interface NavGroupProps {
  items: SidebarNavNode[]
  menuMode: MenuMode
  activeParentNode: SidebarNavNode | null
  isRouteActive: (url?: string | null) => boolean
  onEnterSubmenu: (node: SidebarNavNode) => void
  onExitSubmenu: () => void
}

function hasActiveDescendant(
  node: SidebarNavNode,
  isRouteActive: (url?: string | null) => boolean
): boolean {
  if (isRouteActive(node.url)) return true
  return node.children.some((child) =>
    hasActiveDescendant(child, isRouteActive)
  )
}

function DropdownSubMenuItems({
  items,
  isRouteActive,
}: {
  items: SidebarNavNode[]
  isRouteActive: (url?: string | null) => boolean
}) {
  return (
    <>
      {items.map((child) => {
        const ChildIcon = child.icon
        const hasChildren = child.children.length > 0

        if (hasChildren) {
          const active = hasActiveDescendant(child, isRouteActive)
          return (
            <DropdownMenuSub key={child.id}>
              <DropdownMenuSubTrigger
                className={cn(
                  active && 'bg-accent font-medium text-accent-foreground'
                )}
              >
                <ChildIcon className='mr-2 size-4' />
                <span className='max-w-52 text-wrap'>{child.title}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownSubMenuItems
                  items={child.children}
                  isRouteActive={isRouteActive}
                />
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )
        }

        if (!child.url) return null

        return (
          <DropdownMenuItem key={child.id} asChild>
            <DynamicLink
              to={child.url}
              className={cn(
                'transition-colors [&>svg]:transition-colors hover:[&>svg]:text-primary',
                isRouteActive(child.url) &&
                  'bg-accent font-medium text-accent-foreground [&>svg]:text-primary'
              )}
            >
              <ChildIcon className='size-4' />
              <span className='max-w-52 text-wrap'>{child.title}</span>
            </DynamicLink>
          </DropdownMenuItem>
        )
      })}
    </>
  )
}

function SidebarSubMenuItems({
  items,
  isRouteActive,
  onNavigate,
}: {
  items: SidebarNavNode[]
  isRouteActive: (url?: string | null) => boolean
  onNavigate: () => void
}) {
  return (
    <>
      {items.map((subItem) => {
        const SubIcon = subItem.icon
        const hasChildren = subItem.children.length > 0

        if (hasChildren) {
          const active = hasActiveDescendant(subItem, isRouteActive)
          return (
            <Collapsible
              key={subItem.id}
              asChild
              defaultOpen={active}
              className='group/sub-collapsible'
            >
              <SidebarMenuSubItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuSubButton asChild isActive={active}>
                    <button type='button' className='w-full text-left'>
                      <SubIcon />
                      <span>{subItem.title}</span>
                      <ChevronRight className='ml-auto size-4 transition-transform duration-200 group-data-[state=open]/sub-collapsible:rotate-90' />
                    </button>
                  </SidebarMenuSubButton>
                </CollapsibleTrigger>
                <CollapsibleContent className='CollapsibleContent'>
                  <SidebarMenuSub>
                    <SidebarSubMenuItems
                      items={subItem.children}
                      isRouteActive={isRouteActive}
                      onNavigate={onNavigate}
                    />
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuSubItem>
            </Collapsible>
          )
        }

        if (!subItem.url) return null

        return (
          <SidebarMenuSubItem key={subItem.id}>
            <SidebarMenuSubButton asChild isActive={isRouteActive(subItem.url)}>
              <DynamicLink to={subItem.url} onClick={onNavigate}>
                <SubIcon />
                <span>{subItem.title}</span>
              </DynamicLink>
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        )
      })}
    </>
  )
}

export function NavGroup({
  items,
  menuMode,
  activeParentNode,
  isRouteActive,
  onEnterSubmenu,
  onExitSubmenu,
}: NavGroupProps) {
  const { t } = useTranslation('common')
  const { state, isMobile, setOpenMobile } = useSidebar()

  const closeMobile = () => setOpenMobile(false)

  return (
    <SidebarGroup>
      <SidebarGroupLabel>
        {menuMode === 'stacked' && activeParentNode ? (
          <button
            type='button'
            onClick={onExitSubmenu}
            className='inline-flex items-center gap-1 text-xs font-semibold text-foreground transition-colors hover:text-primary'
          >
            <ChevronLeft className='size-3.5' />
            <span>{activeParentNode.title}</span>
          </button>
        ) : (
          t('nav.quickActions')
        )}
      </SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const Icon = item.icon
          const hasChildren = item.children.length > 0
          const active = hasActiveDescendant(item, isRouteActive)

          if (!hasChildren && item.url) {
            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  asChild
                  isActive={isRouteActive(item.url)}
                  tooltip={item.title}
                >
                  <DynamicLink to={item.url} onClick={closeMobile}>
                    <Icon />
                    <span>{item.title}</span>
                  </DynamicLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          }

          if (menuMode === 'stacked' && hasChildren) {
            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  isActive={active}
                  tooltip={item.title}
                  onClick={() => onEnterSubmenu(item)}
                >
                  <Icon />
                  <span>{item.title}</span>
                  <ChevronRight className='ml-auto size-4' />
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          }

          if (state === 'collapsed' && !isMobile) {
            return (
              <SidebarMenuItem key={item.id}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton tooltip={item.title} isActive={active}>
                      <Icon />
                      <span>{item.title}</span>
                      <ChevronRight className='ml-auto transition-transform duration-200' />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    side='right'
                    align='start'
                    sideOffset={4}
                  >
                    <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownSubMenuItems
                      items={item.children}
                      isRouteActive={isRouteActive}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            )
          }

          return (
            <Collapsible
              key={item.id}
              asChild
              defaultOpen={active}
              className='group/collapsible'
            >
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip={item.title} isActive={active}>
                    <Icon />
                    <span>{item.title}</span>
                    <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent className='CollapsibleContent'>
                  <SidebarMenuSub>
                    <SidebarSubMenuItems
                      items={item.children}
                      isRouteActive={isRouteActive}
                      onNavigate={closeMobile}
                    />
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
