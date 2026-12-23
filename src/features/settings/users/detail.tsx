import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useParams, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { queryKeys } from '@/api/query-keys'
import { getUser } from '@/api/services/users'
import { getErrorMessage } from '@/lib/error-message'
import { formatDateTime } from '@/lib/formatters'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Main } from '@/components/layout/main'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { SettingsLoadErrorCard } from '../components/settings-states'

export function UserDetailRoutePage() {
  const { id } = useParams({ from: '/_authenticated/settings/users/$id/' })
  return <UserDetailPage rawId={id} />
}

function UserDetailPage({ rawId }: { rawId: string }) {
  const { t } = useTranslation(['settings', 'common'])
  const navigate = useNavigate()
  const userId = Number(rawId)
  const isValidUserId = Number.isInteger(userId) && userId > 0

  const {
    data: user,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useQuery({
    queryKey: queryKeys.users.detail(userId),
    queryFn: ({ signal }) => getUser(userId, signal),
    enabled: isValidUserId,
  })

  const goBack = () => {
    void navigate({ to: '/settings/users' })
  }

  return (
    <Main>
      <div className='space-y-4'>
        <Breadcrumbs current={t('settings:users.detailTitle')} />
        {isValidUserId && isPending ? (
          <Card className='w-full'>
            <CardHeader>
              <Skeleton className='h-6 w-40' />
              <Skeleton className='h-4 w-64' />
            </CardHeader>
            <CardContent className='grid gap-4 md:grid-cols-2'>
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className='h-10 w-full' />
              ))}
            </CardContent>
          </Card>
        ) : !isValidUserId || isError ? (
          <SettingsLoadErrorCard
            title={t('settings:users.detailErrorTitle')}
            description={
              isValidUserId
                ? getErrorMessage(error, t('settings:users.detailError'))
                : t('settings:users.invalidId')
            }
            isFetching={isFetching}
            onRetry={isValidUserId ? () => void refetch() : undefined}
            extraAction={
              <Button type='button' variant='outline' onClick={goBack}>
                {t('common:actions.back')}
              </Button>
            }
          />
        ) : user ? (
          <Card className='w-full'>
            <CardHeader className='flex flex-row items-center gap-4 space-y-0'>
              <Button
                type='button'
                variant='outline'
                size='icon'
                className='size-9 shrink-0'
                aria-label={t('settings:users.backToList')}
                onClick={goBack}
              >
                <ArrowLeft className='size-4' />
              </Button>
              <div className='space-y-1'>
                <CardTitle>{t('settings:users.detailTitle')}</CardTitle>
                <CardDescription>
                  {t('settings:users.detailDesc')}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className='space-y-5'>
              <div className='grid gap-4 md:grid-cols-2'>
                <div className='grid gap-2'>
                  <Label htmlFor='detail-name'>
                    {t('settings:users.form.nameLabel')}
                  </Label>
                  <Input
                    id='detail-name'
                    value={user.name || '-'}
                    readOnly
                    disabled
                    className='cursor-default bg-muted text-foreground opacity-90'
                  />
                </div>

                <div className='grid gap-2'>
                  <Label htmlFor='detail-username'>
                    {t('settings:users.form.usernameLabel')}
                  </Label>
                  <Input
                    id='detail-username'
                    value={user.username}
                    readOnly
                    disabled
                    className='cursor-default bg-muted text-foreground opacity-90'
                  />
                </div>

                <div className='grid gap-2'>
                  <Label htmlFor='detail-email'>
                    {t('settings:users.form.emailLabel')}
                  </Label>
                  <Input
                    id='detail-email'
                    value={user.email || '-'}
                    readOnly
                    disabled
                    className='cursor-default bg-muted text-foreground opacity-90'
                  />
                </div>

                <div className='grid gap-2'>
                  <Label htmlFor='detail-phone'>
                    {t('settings:users.form.phoneLabel')}
                  </Label>
                  <Input
                    id='detail-phone'
                    value={user.phone || '-'}
                    readOnly
                    disabled
                    className='cursor-default bg-muted text-foreground opacity-90'
                  />
                </div>

                <div className='grid gap-2'>
                  <Label htmlFor='detail-last-login'>
                    {t('settings:users.columns.lastLogin')}
                  </Label>
                  <Input
                    id='detail-last-login'
                    value={formatDateTime(user.last_login_at)}
                    readOnly
                    disabled
                    className='cursor-default bg-muted text-foreground opacity-90'
                  />
                </div>

                <div className='grid gap-2 md:col-span-2'>
                  <Label htmlFor='detail-address'>
                    {t('settings:users.form.addressLabel')}
                  </Label>
                  <Textarea
                    id='detail-address'
                    value={user.address || '-'}
                    readOnly
                    disabled
                    rows={3}
                    className='cursor-default bg-muted text-foreground opacity-90'
                  />
                </div>
              </div>

              <div className='grid gap-4 border-t pt-4 md:grid-cols-2'>
                <div className='grid gap-2'>
                  <Label>{t('settings:users.detail.rolesTitle')}</Label>
                  {user.roles.length > 0 ? (
                    <div className='flex flex-wrap gap-1.5'>
                      {user.roles.map((role) => (
                        <Badge key={role.m_roles_id} variant='secondary'>
                          {role.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className='text-sm text-muted-foreground'>
                      {t('settings:users.detail.noRoles')}
                    </p>
                  )}
                </div>

                <div className='grid gap-2'>
                  <Label>
                    {t('settings:users.detail.directPermissionsTitle')}
                  </Label>
                  {user.direct_permissions.length > 0 ? (
                    <div className='flex flex-wrap gap-1.5'>
                      {user.direct_permissions.map((permission) => (
                        <Badge
                          key={permission.m_permissions_id}
                          variant='outline'
                          className='font-mono text-xs'
                        >
                          {permission.code}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className='text-sm text-muted-foreground'>
                      {t('settings:users.detail.noDirectPermissions')}
                    </p>
                  )}
                </div>

                <div className='grid gap-2 md:col-span-2'>
                  <Label>
                    {t('settings:users.detail.effectivePermissionsTitle', {
                      count: user.effective_permissions.length,
                    })}
                  </Label>
                  {user.effective_permissions.length > 0 ? (
                    <div className='flex flex-wrap gap-1.5'>
                      {user.effective_permissions.map((code) => (
                        <Badge
                          key={code}
                          variant='outline'
                          className='font-mono text-xs'
                        >
                          {code}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className='text-sm text-muted-foreground'>
                      {t('settings:users.detail.noEffectivePermissions')}
                    </p>
                  )}
                </div>
              </div>

              <div className='flex items-center gap-3 border-t pt-4'>
                <Switch
                  id='detail-is-active'
                  checked={Boolean(user.is_active)}
                  disabled
                />
                <Label
                  htmlFor='detail-is-active'
                  className='text-sm font-medium'
                >
                  {user.is_active
                    ? t('settings:users.form.accountActive')
                    : t('settings:users.form.accountInactive')}
                </Label>
              </div>

              <div className='flex justify-end border-t pt-4'>
                <Button type='button' variant='outline' onClick={goBack}>
                  {t('common:actions.back')}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </Main>
  )
}
