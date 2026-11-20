import { Check, ChevronsUpDown, Drama, LogOut, Users } from 'lucide-react'
import { useImpersonable, useUsers } from '@/lib/api/hooks'
import { ROLES, type IamUser } from '@/lib/api/types'
import { useImpersonation } from '@/hooks/use-impersonation'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { StatusBadge } from '@/components/status-badge'

function initials(name: string) {
  return name
    .split(/[\s-]+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

/** Second line under a user's name: FA supervisor or the client's party. */
function useUserHint() {
  const { session } = useMessages(common)
  return (u: IamUser) =>
    u.roles.includes('FA') && u.supervisor
      ? session.reportsTo(u.supervisor)
      : u.partyAlias
        ? u.partyAlias
        : u.username
}

function UserRow({ user, selected }: { user: IamUser; selected?: boolean }) {
  const { session } = useMessages(common)
  const hint = useUserHint()
  return (
    <>
      <Avatar className='h-7 w-7 rounded-md'>
        <AvatarFallback className='rounded-md text-xs'>{initials(user.displayName || user.username)}</AvatarFallback>
      </Avatar>
      <div className='grid flex-1 leading-tight'>
        <span className='flex items-center gap-1.5 text-sm'>
          {user.displayName || user.username}
          {!user.active && (
            <Badge variant='secondary' className='px-1 py-0 text-[10px]'>
              {session.inactive}
            </Badge>
          )}
        </span>
        <span className='truncate text-xs text-muted-foreground'>{hint(user)}</span>
      </div>
      {selected && <Check className='size-4 text-primary' />}
    </>
  )
}

/** Who uses the console: pick the signed-in user (grouped by role) and optionally impersonate. */
export function UserSwitcher() {
  const { isMobile } = useSidebar()
  const { session } = useMessages(common)
  const { username, impersonating, start, stop, signIn } = useImpersonation()
  const hint = useUserHint()
  const { data: users = [] } = useUsers()
  const { data: impersonable = [], isLoading: impersonableLoading } = useImpersonable(username)
  const real = users.find((u) => u.username === username)
  const target = impersonating ? users.find((u) => u.username === impersonating) : undefined
  const name = real?.displayName ?? username
  const role = (target ?? real)?.roles[0]

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size='lg'
              className={cn(
                'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground',
                impersonating && 'ring-1 ring-amber-500/60'
              )}
            >
              <Avatar className='h-8 w-8 rounded-lg'>
                <AvatarFallback className='rounded-lg bg-primary/15 font-semibold text-primary'>
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <div className='grid flex-1 text-start text-sm leading-tight'>
                <span className='flex items-center gap-1.5 truncate font-semibold'>
                  {name}
                  {real?.roles.map((r) => <StatusBadge key={r} value={r} dot={false} label={r} className='px-1.5 py-0 text-[10px]' />)}
                </span>
                <span className={cn('truncate text-xs', impersonating ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground')}>
                  {impersonating ? session.actingAs(impersonating) : real ? hint(real) : username}
                </span>
              </div>
              <ChevronsUpDown className='ms-auto size-4' />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-(--radix-dropdown-menu-trigger-width) min-w-72 rounded-lg'
            side={isMobile ? 'bottom' : 'right'}
            align='end'
            sideOffset={4}
          >
            {impersonating && (
              <>
                <DropdownMenuItem onClick={stop} className='gap-2 p-2 text-amber-700 dark:text-amber-400'>
                  <LogOut className='size-4' />
                  <span className='flex-1'>{session.stopImpersonating}</span>
                  {role && <StatusBadge value={role} dot={false} label={role} className='px-1.5 py-0 text-[10px]' />}
                  <span className='text-xs'>{impersonating}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className='gap-2 p-2'>
                <Drama className='size-4' /> {session.impersonate}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className='max-h-96 min-w-64 overflow-y-auto'>
                <DropdownMenuLabel className='text-xs font-normal text-muted-foreground'>
                  {session.impersonateHint}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {!impersonableLoading && impersonable.length === 0 && (
                  <DropdownMenuItem disabled className='text-xs'>
                    {session.nobodyToImpersonate}
                  </DropdownMenuItem>
                )}
                {ROLES.map((r) => {
                  const group = impersonable.filter((u) => u.roles.includes(r))
                  if (!group.length) return null
                  return (
                    <DropdownMenuGroup key={r}>
                      <DropdownMenuLabel className='text-xs text-muted-foreground'>{session.groups[r]}</DropdownMenuLabel>
                      {group.map((u) => (
                        <DropdownMenuItem
                          key={u.username}
                          disabled={!u.active}
                          onClick={() => start(u.username)}
                          className='gap-2 p-2'
                        >
                          <UserRow user={u} selected={u.username === impersonating} />
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  )
                })}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className='flex items-center gap-2 text-xs text-muted-foreground'>
              <Users className='size-3.5' /> {session.switchUser}
            </DropdownMenuLabel>
            {ROLES.map((r) => {
              const group = users.filter((u) => u.roles.includes(r))
              if (!group.length) return null
              return (
                <DropdownMenuGroup key={r}>
                  <DropdownMenuLabel className='flex items-center gap-2 pt-2 text-xs'>
                    <StatusBadge value={r} dot={false} label={r} className='px-1.5 py-0 text-[10px]' />
                    {session.groups[r]}
                  </DropdownMenuLabel>
                  {group.map((u) => (
                    <DropdownMenuItem
                      key={u.username}
                      disabled={!u.active}
                      onClick={() => signIn(u.username)}
                      className='gap-2 p-2'
                    >
                      <UserRow user={u} selected={u.username === username} />
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
