import { money, num } from '@/lib/format'
import { ArrowDownToLine, ArrowUpFromLine, Banknote, LineChart } from 'lucide-react'
import { getMessages } from '@/i18n'
import { orders } from '@/i18n/messages/orders'
import type { Order, OrderLeg, OrderType } from '@/lib/api/types'

/** Icons per order type; the translated label is enumLabel(orderType) from '@/i18n/enum'. */
export const orderTypeMeta: Record<OrderType, { icon: React.ComponentType<{ className?: string }> }> = {
  JOURNAL_CASH: { icon: Banknote },
  JOURNAL_SECURITIES: { icon: LineChart },
  ACH_DEPOSIT: { icon: ArrowDownToLine },
  ACH_WITHDRAWAL: { icon: ArrowUpFromLine },
}

export const isAch = (o: Pick<Order, 'orderType'>) => o.orderType.startsWith('ACH')

/** Needs a Home Office user's approval (four eyes) before it can be submitted. */
export const awaitingApproval = (o: Order) =>
  o.status === 'ELIGIBLE' && o.approvalRequired && !o.approvedBy

export const inFlight = (o: Order) => o.status === 'QUEUED' || o.status === 'PROCESSING'

/** "1 → 6", "Bank ••6789 → 3" */
export function route(o: Order) {
  const bank = getMessages(orders).meta.bank
  if (o.orderType === 'ACH_DEPOSIT') return `${bank} ••${o.bankLast4 ?? '????'} → #${o.toAccountId}`
  if (o.orderType === 'ACH_WITHDRAWAL')
    return `#${o.fromAccountId} → ${bank} ••${o.bankLast4 ?? '????'}`
  return `#${o.fromAccountId} → #${o.toAccountId}`
}

/** Orders get their ORD-n reference on submit; drafts show their id until then. */
export const ref = (o: Pick<Order, 'id' | 'orderRef'>) => o.orderRef ?? `${getMessages(orders).meta.draft} #${o.id}`

const isCash = (l: Pick<OrderLeg, 'orderType' | 'assetCode'>) => l.orderType === 'JOURNAL_CASH' || l.orderType.startsWith('ACH')

export const legAmount = (l: Pick<OrderLeg, 'orderType' | 'assetCode' | 'quantity'>) =>
  isCash(l) ? money(l.quantity, l.assetCode) : `${num(l.quantity)} ${l.assetCode}`

/** Short "2 AAPL + $100.00" style summary of an order's transactions. */
export function legsSummary(order: Order) {
  const legs = order.legs ?? []
  if (legs.length <= 1) return order.assetCode === 'USD' ? money(order.quantity) : `${num(order.quantity)} ${order.assetCode}`
  return legs.map(legAmount).join(' + ')
}

