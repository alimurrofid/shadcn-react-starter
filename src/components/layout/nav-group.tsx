import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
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
        {menuMode === 'vercel' && activeParentNode ? (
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
                  <Link to={item.url as never} onClick={closeMobile}>
                    <Icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          }

          if (menuMode === 'vercel' && hasChildren) {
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
                    {item.children.map((child) => {
                      const ChildIcon = child.icon
                      if (!child.url) return null
                      return (
                        <DropdownMenuItem key={child.id} asChild>
                          <Link
                            to={child.url as never}
                            className={cn(
                              'transition-colors [&>svg]:transition-colors hover:[&>svg]:text-primary',
                              isRouteActive(child.url) &&
                                'bg-accent font-medium text-accent-foreground [&>svg]:text-primary'
                            )}
                          >
                            <ChildIcon className='size-4' />
                            <span className='max-w-52 text-wrap'>
                              {child.title}
                            </span>
                          </Link>
                        </DropdownMenuItem>
                      )
                    })}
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
                    {item.children.map((subItem) => {
                      const SubIcon = subItem.icon
                      if (!subItem.url) return null
                      return (
                        <SidebarMenuSubItem key={subItem.id}>
                          <SidebarMenuSubButton
                            asChild
                            isActive={isRouteActive(subItem.url)}
                          >
                            <Link
                              to={subItem.url as never}
                              onClick={closeMobile}
                            >
                              <SubIcon />
                              <span>{subItem.title}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      )
                    })}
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
