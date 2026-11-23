import { ChevronDown } from 'lucide-react'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { orderLegs } from '@/i18n/messages/order-legs'
import type { Order } from '@/lib/api/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { StatusBadge } from '@/components/status-badge'
import { legAmount } from '../meta'
import { EligibilityPanel } from './eligibility-panel'

/** Transactions of a multi-asset order with their own eligibility and ledger status. */
export function OrderLegsCard({ order }: { order: Order }) {
  const t = useMessages(orderLegs)
  const label = useEnumLabel()
  const legs = order.legs ?? []
  if (legs.length <= 1) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {t.title} <span className='text-muted-foreground'>· {t.count(legs.length)}</span>
        </CardTitle>
        <CardDescription>{t.description}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-2'>
        <div className='hidden grid-cols-[1fr_1fr_1fr_auto_auto] gap-3 px-3 text-xs font-medium text-muted-foreground md:grid'>
          <span>{t.columns.ref}</span>
          <span>{t.columns.asset}</span>
          <span>{t.columns.quantity}</span>
          <span>{t.columns.eligibility}</span>
          <span>{t.columns.ledger}</span>
        </div>
        {legs.map((l) => (
          <Collapsible key={l.legNo} className='rounded-lg border'>
            <div className='grid grid-cols-2 items-center gap-3 p-3 md:grid-cols-[1fr_1fr_1fr_auto_auto]'>
              <span className='font-mono text-xs'>{l.legRef}</span>
              <span>
                <span className='font-semibold'>{l.assetCode}</span>{' '}
                <span className='text-xs text-muted-foreground'>{label(l.orderType)}</span>
              </span>
              <span className='tabular-nums'>{legAmount(l)}</span>
              <span className='flex items-center gap-1'>
                {l.decision ? <StatusBadge value={l.decision} /> : <span className='text-xs text-muted-foreground'>{t.notChecked}</span>}
                {l.eligibility && (
                  <CollapsibleTrigger asChild>
                    <Button variant='ghost' size='icon' className='size-7'>
                      <ChevronDown />
                    </Button>
                  </CollapsibleTrigger>
                )}
              </span>
              <span>
                {l.transactionStatus ? (
                  <StatusBadge value={l.transactionStatus} />
                ) : (
                  <span className='text-xs text-muted-foreground'>{t.notSent}</span>
                )}
              </span>
              {l.reason && (
                <p
                  className={
                    l.reasonCode === 'AWAITING_BUSINESS_HOURS'
                      ? 'col-span-full text-xs text-muted-foreground'
                      : 'col-span-full text-xs text-destructive'
                  }
                >
                  {l.reasonCode && <span className='font-mono'>{l.reasonCode}</span>} — {l.reason}
                </p>
              )}
            </div>
            {l.eligibility && (
              <CollapsibleContent className='border-t p-3'>
                <EligibilityPanel result={l.eligibility} compact />
              </CollapsibleContent>
            )}
          </Collapsible>
        ))}
      </CardContent>
    </Card>
  )
}
