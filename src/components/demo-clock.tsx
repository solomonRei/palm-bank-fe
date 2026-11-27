import { Check, Clock, FlaskConical } from 'lucide-react'
import { useMessages } from '@/i18n'
import { demoClock as messages } from '@/i18n/messages/demo-clock'
import { portfolio } from '@/lib/api/client'
import { useApiMutation, useDemoClock } from '@/lib/api/hooks'
import type { DemoClockPreset } from '@/lib/api/types'
import { clockLabel, dateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TIME_ZONES, useTimeZone } from '@/stores/time-zone-store'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const PRESETS: DemoClockPreset[] = ['MIDDAY', 'BEFORE_CUTOFF', 'AFTER_CUTOFF', 'WEEKEND', 'HOLIDAY', 'NEXT_OPEN', 'REAL']

/**
 * Header clock: the brokerage time (real or shifted for a demo) with the market state, the time zone the UI
 * shows dates in, and — for Home Office — presets that move EsPortfolio's clock to a weekend, after the EOD
 * cutoff, a holiday or the next opening.
 */
export function DemoClockSwitch() {
  const t = useMessages(messages)
  const { zone, setZone } = useTimeZone()
  const { isHO } = useCurrentUser()
  const { data: clock } = useDemoClock()
  const shift = useApiMutation((p: DemoClockPreset) => portfolio.setDemoClock(p), {
    invalidate: [['portfolio'], ['orders']],
    success: (r) => t.set(clockLabel(r.now)),
  })
  const w = clock?.window
  const open = w?.open ?? true
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          size='sm'
          aria-label={t.button}
          className={cn(
            'gap-1.5 rounded-full px-2.5',
            clock?.simulated && 'bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
          )}
        >
          {clock?.simulated ? <FlaskConical className='size-4' /> : <Clock className='size-4' />}
          <span className='text-xs font-semibold tabular-nums'>{clock ? clockLabel(clock.now) : '—'}</span>
          <span className={cn('size-2 rounded-full', open ? 'bg-emerald-500' : 'bg-rose-500')} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-72'>
        {clock && (
          <div className='space-y-1 px-2 py-1.5 text-xs'>
            <div className='flex items-center gap-2'>
              <Badge variant={clock.simulated ? 'default' : 'outline'} className={cn(clock.simulated && 'bg-amber-500')}>
                {clock.simulated ? t.simulated : t.real}
              </Badge>
              <span className='font-medium tabular-nums'>{dateTime(clock.now)}</span>
            </div>
            <p className={cn('font-medium', open ? 'text-emerald-600' : 'text-rose-600')}>
              {open ? t.open : t.closed}
              <span className='font-normal text-muted-foreground'>
                {' · '}
                {open && w?.closesAt ? t.closesAt(dateTime(w.closesAt)) : w?.nextOpen ? t.nextOpen(dateTime(w.nextOpen)) : ''}
              </span>
            </p>
          </div>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className='text-xs text-muted-foreground'>{t.zoneTitle}</DropdownMenuLabel>
        {TIME_ZONES.map((z) => (
          <DropdownMenuItem key={z} onClick={() => setZone(z)} className='gap-2'>
            <span className='flex-1'>{t.zones[z]}</span>
            {z === zone && <Check className='size-4 text-primary' />}
          </DropdownMenuItem>
        ))}
        {isHO && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className='space-y-0.5'>
              <span className='block text-xs text-muted-foreground'>{t.demoTitle}</span>
              <span className='block text-[11px] font-normal text-muted-foreground'>{t.demoHint}</span>
            </DropdownMenuLabel>
            {PRESETS.filter((p) => p !== 'REAL' || clock?.simulated).map((p) => (
              <DropdownMenuItem key={p} disabled={shift.isPending} onClick={() => shift.mutate(p)}>
                {t.presets[p]}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
