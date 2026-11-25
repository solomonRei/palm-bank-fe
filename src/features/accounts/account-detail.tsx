import { Link, getRouteApi } from '@tanstack/react-router'
import { ArrowDownToLine, ArrowLeft, ArrowLeftRight, Ban, UserRound } from 'lucide-react'
import { useAccount } from '@/lib/api/hooks'
import { date } from '@/lib/format'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AppHeader } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatusBadge } from '@/components/status-badge'
import { ActivityTab } from './components/activity-tab'
import { BanksTab } from './components/banks-tab'
import { DocumentsTab } from './components/documents-tab'
import { OwnerAvatars } from './components/owner-avatars'
import { PortfolioTab } from './components/portfolio-tab'
import { ProfileTab } from './components/profile-tab'
import { SettingsTab } from './components/settings-tab'

const routeApi = getRouteApi('/_authenticated/accounts/$accountId')

export function AccountDetail() {
  const { accountId } = routeApi.useParams()
  const { tab = 'portfolio' } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const id = Number(accountId)
  const { data: account, isLoading, error } = useAccount(id)
  const t = useMessages(accounts).detail
  const c = useMessages(common)
  const label = useEnumLabel()

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <Button variant='ghost' size='sm' className='-ms-2' asChild>
          <Link to='/accounts'>
            <ArrowLeft /> {c.nav.accounts}
          </Link>
        </Button>
        {isLoading && <Skeleton className='h-16 w-96' />}
        {error && (
          <Alert variant='destructive'>
            <AlertTitle>{t.notFound(accountId)}</AlertTitle>
            <AlertDescription>{t.notFoundDesc}</AlertDescription>
          </Alert>
        )}
        {account && (
          <>
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div className='flex items-center gap-4'>
                <OwnerAvatars owners={account.owners} size='lg' />
                <div className='space-y-1'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <h1 className='text-2xl font-bold tracking-tight'>
                      {account.owners.map((o) => o.alias).join(' & ')}
                    </h1>
                    <StatusBadge value={account.status} />
                    {account.configuration.transfersSuspended && (
                      <Badge variant='destructive'>
                        <Ban /> {t.transfersSuspended}
                      </Badge>
                    )}
                  </div>
                  <p className='text-muted-foreground'>
                    #{account.id} · <span className='font-mono text-sm'>{account.accountNum}</span> ·{' '}
                    {label(account.accountType)} · {label(account.registrationType)} ·{' '}
                    {account.settlementCurrency} · {t.opened(date(account.openedAt))}
                    {account.advisor && (
                      <>
                        {' · '}
                        <span className='inline-flex items-center gap-1'>
                          <UserRound className='size-3.5' /> {t.advisor(account.advisor)}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className='flex gap-2'>
                <Button variant='outline' asChild>
                  <Link to='/orders' search={{ create: 'ach', accountId: id }}>
                    <ArrowDownToLine /> ACH
                  </Link>
                </Button>
                <Button asChild>
                  <Link to='/orders/new' search={{ accountId: id }}>
                    <ArrowLeftRight /> {t.journal}
                  </Link>
                </Button>
              </div>
            </div>

            <Tabs value={tab} onValueChange={(t) => navigate({ search: { tab: t as typeof tab }, replace: true })}>
              <TabsList className='h-auto flex-wrap'>
                <TabsTrigger value='portfolio'>{t.tabs.portfolio}</TabsTrigger>
                <TabsTrigger value='activity'>{t.tabs.activity}</TabsTrigger>
                <TabsTrigger value='banks'>{t.tabs.banks}</TabsTrigger>
                <TabsTrigger value='settings'>{t.tabs.settings}</TabsTrigger>
                <TabsTrigger value='profile'>{t.tabs.owners}</TabsTrigger>
                <TabsTrigger value='documents'>{t.tabs.documents}</TabsTrigger>
              </TabsList>
              <TabsContent value='portfolio' className='mt-4'>
                <PortfolioTab accountId={id} />
              </TabsContent>
              <TabsContent value='activity' className='mt-4'>
                <ActivityTab accountId={id} />
              </TabsContent>
              <TabsContent value='banks' className='mt-4'>
                <BanksTab accountId={id} ownerName={account.owners[0]?.alias ?? ''} />
              </TabsContent>
              <TabsContent value='settings' className='mt-4'>
                <SettingsTab account={account} />
              </TabsContent>
              <TabsContent value='profile' className='mt-4'>
                <ProfileTab owners={account.owners} />
              </TabsContent>
              <TabsContent value='documents' className='mt-4'>
                <DocumentsTab accountId={id} />
              </TabsContent>
            </Tabs>
          </>
        )}
      </Main>
    </>
  )
}
