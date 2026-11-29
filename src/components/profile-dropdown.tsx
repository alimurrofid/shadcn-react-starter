import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import useDialogState from '@/hooks/use-dialog-state'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SignOutDialog } from '@/components/sign-out-dialog'

function getInitials(name?: string | null, username?: string | null): string {
  const source = (name || username || 'U').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function ProfileDropdown() {
  const { t } = useTranslation('common')
  const [open, setOpen] = useDialogState()
  const user = useAuthStore((state) => state.user)

  const displayName = user?.name ?? user?.username ?? '-'
  const displaySubtitle = user?.email ?? user?.username ?? ''
  const initials = getInitials(user?.name, user?.username)

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant='ghost'
            className='flex h-9 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-accent'
          >
            <Avatar className='size-7 rounded-full'>
              <AvatarFallback className='rounded-full text-xs font-medium'>
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className='hidden flex-col text-left leading-tight md:flex'>
              <span className='max-w-30 truncate text-xs font-semibold text-foreground'>
                {displayName}
              </span>
              {user?.username && (
                <span className='max-w-30 truncate text-[10px] text-muted-foreground'>
                  {user.username}
                </span>
              )}
            </div>
            <ChevronDown className='hidden size-3.5 text-muted-foreground md:block' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-56' align='end' forceMount>
          <DropdownMenuLabel className='font-normal'>
            <div className='flex flex-col gap-1.5'>
              <p className='text-sm leading-none font-medium'>{displayName}</p>
              {displaySubtitle && (
                <p className='text-xs leading-none text-muted-foreground'>
                  {displaySubtitle}
                </p>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link to='/settings/profile'>{t('userMenu.profile')}</Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive' onClick={() => setOpen(true)}>
            {t('userMenu.signOut')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}
