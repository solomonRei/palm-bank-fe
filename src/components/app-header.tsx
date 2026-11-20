import { Link } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { useAlertSummary } from '@/lib/api/hooks'
import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useAlertStreamStatus } from '@/context/alert-stream-provider'
import { cn } from '@/lib/utils'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { LanguageSwitch } from '@/components/language-switch'
import { DemoClockSwitch } from '@/components/demo-clock'

export function AppHeader() {
  const { data } = useAlertSummary()
  const live = useAlertStreamStatus()
  const { header } = useMessages(common)
  const open = data?.open ?? 0
  return (
    <Header fixed>
      <Search className='me-auto' placeholder={header.search} />
      <span
        className='hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex'
        title={live ? header.liveTitle : header.offlineTitle}
      >
        <span
          className={cn(
            'size-2 rounded-full',
            live ? 'bg-emerald-500 shadow-[0_0_0_3px] shadow-emerald-500/20' : 'bg-amber-500'
          )}
        />
        {live ? header.live : header.offline}
      </span>
      <Button variant='ghost' size='icon' className='relative rounded-full' asChild>
        <Link to='/alerts' aria-label={header.openAlerts(open)}>
          <Bell className='size-[1.2rem]' />
          {open > 0 && (
            <span className='absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white'>
              {open > 99 ? '99+' : open}
            </span>
          )}
        </Link>
      </Button>
      <DemoClockSwitch />
      <LanguageSwitch />
      <ThemeSwitch />
      <ConfigDrawer />
    </Header>
  )
}

export function PageTitle({
  title,
  description,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        {description && <p className='text-muted-foreground'>{description}</p>}
      </div>
      {children && <div className='flex flex-wrap items-center gap-2'>{children}</div>}
    </div>
  )
}
