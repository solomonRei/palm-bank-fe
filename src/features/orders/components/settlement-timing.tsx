import { useEffect, useState } from 'react'
import { Clock, Loader2, MoonStar } from 'lucide-react'
import { useMessages } from '@/i18n'
import { settlement } from '@/i18n/messages/settlement'
import { useBusinessWindow, useDemoClock } from '@/lib/api/hooks'
import type { BusinessWindow, Order } from '@/lib/api/types'
import { dateTime } from '@/lib/format'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'

export const AWAITING_BUSINESS_HOURS = 'AWAITING_BUSINESS_HOURS'

const hours = (w: BusinessWindow) => `${w.opensAt.slice(0, 5)}–${w.cutoff.slice(0, 5)} ${w.zone.replace('_', ' ')}`

/** Wizard: tells up front when the order will actually be processed. */
export function BusinessWindowNote() {
  const t = useMessages(settlement)
  const { data: w } = useBusinessWindow()
  if (!w?.enabled) return null
  if (w.open) {
    return (
      <p className='flex items-center gap-2 text-xs text-muted-foreground'>
        <Clock className='size-3.5' /> {t.openNote(dateTime(w.closesAt))}
      </p>
    )
  }
  return (
    <Alert>
      <MoonStar />
      <AlertTitle>{t.closedTitle}</AlertTitle>
      <AlertDescription>{t.closed(hours(w), dateTime(w.nextOpen))}</AlertDescription>
    </Alert>
  )
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [active])
  return now
}

/** Order page: progress of a submitted order until the ledger settles it, or why it waits. */
export function SettlementProgress({ order }: { order: Order }) {
  const t = useMessages(settlement)
  const inFlight = ['QUEUED', 'PROCESSING'].includes(order.status)
  // the brokerage clock may be shifted for a demo: compare its times on its own clock
  const offset = (useDemoClock().data?.offsetSeconds ?? 0) * 1000
  const now = useNow(inFlight && !!order.expectedSettlementAt) + offset
  if (!inFlight) return null
  if (order.reasonCode === AWAITING_BUSINESS_HOURS) {
    return (
      <Alert>
        <MoonStar />
        <AlertTitle>{t.waitingTitle}</AlertTitle>
        <AlertDescription>
          {t.waiting(dateTime(order.expectedSettlementAt))}
          {order.reason && <span className='text-xs'>{order.reason}</span>}
        </AlertDescription>
      </Alert>
    )
  }
  if (!order.expectedSettlementAt) return null
  const end = new Date(order.expectedSettlementAt).getTime()
  const start = new Date(order.submittedAt ?? order.updatedAt).getTime() + offset
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  const pct = end > start ? Math.min(100, Math.max(3, ((now - start) / (end - start)) * 100)) : 100
  return (
    <Alert>
      <Loader2 className='animate-spin' />
      <AlertTitle className='flex justify-between gap-2'>
        {t.processingTitle}
        <span className='font-normal text-muted-foreground tabular-nums'>{t.processing(left)}</span>
      </AlertTitle>
      <AlertDescription className='space-y-2'>
        <Progress value={pct} className='h-1.5' />
        <span className='text-xs'>{t.expectedAt(dateTime(order.expectedSettlementAt))}</span>
      </AlertDescription>
    </Alert>
  )
}
