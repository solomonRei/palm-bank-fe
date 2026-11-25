import { useNavigate } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { useOrders, useTransactions } from '@/lib/api/hooks'
import type { LedgerTransaction, Order } from '@/lib/api/types'
import { dateTime, money, num, relative } from '@/lib/format'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/data-table'
import { StatusBadge } from '@/components/status-badge'
import { ref, route } from '@/features/orders/meta'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'

const amount = (r: { assetCode: string; quantity: number }) =>
  r.assetCode === 'USD' ? money(r.quantity) : `${num(r.quantity)} ${r.assetCode}`

export function ActivityTab({ accountId }: { accountId: number }) {
  const navigate = useNavigate()
  const t = useMessages(accounts).activity
  const label = useEnumLabel()
  const { data: orders, isLoading } = useOrders({ accountId })
  const { data: txs, isLoading: txLoading } = useTransactions(accountId)

  const orderColumns: ColumnDef<Order>[] = [
    { id: 'orderRef', accessorFn: (o) => ref(o), header: t.order, cell: ({ getValue }) => <span className='font-medium'>{getValue<string>()}</span> },
    { accessorKey: 'orderType', header: t.type, cell: ({ row }) => label(row.original.orderType) },
    { id: 'route', header: t.route, accessorFn: route, cell: ({ getValue }) => <span className='font-mono text-xs'>{getValue<string>()}</span> },
    { id: 'amount', header: t.amount, meta: { className: 'text-end tabular-nums' }, cell: ({ row }) => amount(row.original) },
    { accessorKey: 'status', header: t.status, cell: ({ getValue }) => <StatusBadge value={getValue<string>()} /> },
    { accessorKey: 'createdAt', header: t.created, cell: ({ getValue }) => <span className='text-muted-foreground'>{relative(getValue<string>())}</span> },
  ]
  const txColumns: ColumnDef<LedgerTransaction>[] = [
    { accessorKey: 'id', header: '#', cell: ({ getValue }) => <span className='tabular-nums'>{getValue<number>()}</span> },
    { accessorKey: 'orderRef', header: t.order },
    { id: 'direction', header: t.direction, cell: ({ row }) => (row.original.toAccountId === accountId ? t.in : t.out) },
    { id: 'amount', header: t.amount, meta: { className: 'text-end tabular-nums' }, cell: ({ row }) => amount(row.original) },
    { accessorKey: 'status', header: t.status, cell: ({ getValue }) => <StatusBadge value={getValue<string>()} /> },
    { accessorKey: 'settledAt', header: t.settled, cell: ({ row }) => <span className='text-muted-foreground'>{dateTime(row.original.settledAt ?? row.original.expectedSettlementAt)}</span> },
  ]

  return (
    <div className='grid gap-4'>
      <Card>
        <CardHeader>
          <CardTitle>{t.orders}</CardTitle>
          <CardDescription>{t.ordersDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={orderColumns}
            data={orders}
            loading={isLoading}
            toolbar={false}
            initialSorting={[{ id: 'createdAt', desc: true }]}
            onRowClick={(o) => navigate({ to: '/orders/$orderId', params: { orderId: String(o.id) } })}
            emptyText={t.noOrders}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t.ledger}</CardTitle>
          <CardDescription>{t.ledgerDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={txColumns}
            data={txs}
            loading={txLoading}
            toolbar={false}
            initialSorting={[{ id: 'id', desc: true }]}
            emptyText={t.noLedger}
          />
        </CardContent>
      </Card>
    </div>
  )
}
