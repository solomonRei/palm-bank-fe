import { Outlet } from '@tanstack/react-router'
import { Languages, Palette } from 'lucide-react'
import { useMessages } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { Separator } from '@/components/ui/separator'
import { AppHeader } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { SidebarNav } from './components/sidebar-nav'

export function Settings() {
  const t = useMessages(shell).settings
  const sidebarNavItems = [
    { title: t.appearance.title, href: '/settings', icon: <Palette size={18} /> },
    { title: t.language.title, href: '/settings/language', icon: <Languages size={18} /> },
  ]
  return (
    <>
      {/* ===== Top Heading ===== */}
      <AppHeader />

      <Main fixed>
        <div className='space-y-0.5'>
          <h1 className='text-2xl font-bold tracking-tight md:text-3xl'>
            {t.title}
          </h1>
          <p className='text-muted-foreground'>
            {t.description}
          </p>
        </div>
        <Separator className='my-4 lg:my-6' />
        <div className='flex flex-1 flex-col space-y-2 overflow-hidden md:space-y-2 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <aside className='top-0 lg:sticky lg:w-1/5'>
            <SidebarNav items={sidebarNavItems} />
          </aside>
          <div className='flex w-full overflow-y-hidden p-1'>
            <Outlet />
          </div>
        </div>
      </Main>
    </>
  )
}
