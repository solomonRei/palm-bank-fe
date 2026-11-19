import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, ChevronRight, Drama, Languages, Laptop, LogOut, Moon, Sun, UserRound } from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { LANGS, useLang, useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useImpersonable, useUsers } from '@/lib/api/hooks'
import { useImpersonation } from '@/hooks/use-impersonation'
import { useEnumLabel } from '@/i18n/enum'
import { useSidebarData } from './layout/data/sidebar-data'
import { ScrollArea } from './ui/scroll-area'

export function CommandMenu() {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()
  const sidebarData = useSidebarData()
  const t = useMessages(common)
  const setLang = useLang((s) => s.setLang)
  const label = useEnumLabel()
  const session = useImpersonation()
  const { data: users = [] } = useUsers()
  const { data: impersonable = [] } = useImpersonable(session.username, open)

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder={t.command.placeholder} />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pe-1'>
          <CommandEmpty>{t.table.noResults}</CommandEmpty>
          {sidebarData.navGroups.map((group) => (
            <CommandGroup key={group.title} heading={group.title}>
              {group.items.map((navItem, i) => {
                if (navItem.url)
                  return (
                    <CommandItem
                      key={`${navItem.url}-${i}`}
                      value={navItem.title}
                      onSelect={() => {
                        runCommand(() => navigate({ to: navItem.url }))
                      }}
                    >
                      <div className='flex size-4 items-center justify-center'>
                        <ArrowRight className='size-2 text-muted-foreground/80' />
                      </div>
                      {navItem.title}
                    </CommandItem>
                  )

                return navItem.items?.map((subItem, i) => (
                  <CommandItem
                    key={`${navItem.title}-${subItem.url}-${i}`}
                    value={`${navItem.title}-${subItem.url}`}
                    onSelect={() => {
                      runCommand(() => navigate({ to: subItem.url }))
                    }}
                  >
                    <div className='flex size-4 items-center justify-center'>
                      <ArrowRight className='size-2 text-muted-foreground/80' />
                    </div>
                    {navItem.title} <ChevronRight /> {subItem.title}
                  </CommandItem>
                ))
              })}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading={t.session.impersonate}>
            {session.impersonating && (
              <CommandItem value={`stop impersonating ${session.impersonating}`} onSelect={() => runCommand(session.stop)}>
                <LogOut />
                <span>{t.session.stopImpersonating}</span>
                <span className='ms-auto text-xs text-muted-foreground'>{session.impersonating}</span>
              </CommandItem>
            )}
            {impersonable
              .filter((u) => u.active && u.username !== session.impersonating)
              .map((u) => (
                <CommandItem
                  key={u.username}
                  value={`impersonate ${u.username} ${u.displayName}`}
                  onSelect={() => runCommand(() => session.start(u.username))}
                >
                  <Drama />
                  <span>{u.displayName || u.username}</span>
                  <span className='ms-auto text-xs text-muted-foreground'>
                    {u.roles.map((r) => label(r)).join(', ')} · {u.username}
                  </span>
                </CommandItem>
              ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={t.session.switchUser}>
            {users
              .filter((u) => u.active)
              .map((u) => (
                <CommandItem
                  key={u.username}
                  value={`sign in user ${u.username} ${u.displayName}`}
                  onSelect={() => runCommand(() => session.signIn(u.username))}
                >
                  <UserRound />
                  <span>{u.displayName || u.username}</span>
                  <span className='ms-auto text-xs text-muted-foreground'>
                    {u.roles.map((r) => label(r)).join(', ')} · {u.username}
                  </span>
                </CommandItem>
              ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={t.command.theme}>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun /> <span>{t.theme.light}</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='scale-90' />
              <span>{t.theme.dark}</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop />
              <span>{t.theme.system}</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={t.command.language}>
            {LANGS.map((l) => (
              <CommandItem key={l.code} value={`lang ${l.label}`} onSelect={() => runCommand(() => setLang(l.code))}>
                <Languages />
                <span>{l.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}
