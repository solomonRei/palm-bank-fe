import { useMemo } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { ArrowDownToLine, ArrowLeftRight, Hourglass, Loader, Plus } from 'lucide-react'
import { useOrders } from '@/lib/api/hooks'
import { ORDER_STATUSES, type Order } from '@/lib/api/types'
import { useMessages, type Shape } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { orders as ordersMessages } from '@/i18n/messages/orders'
import { relative } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DataTable, DataTableColumnHeader, facetFilter } from '@/components/data-table'
import { AppHeader, PageTitle } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatusBadge } from '@/components/status-badge'
import { CreateOrderDialog } from './components/create-order-dialog'
import { awaitingApproval, inFlight, legsSummary, orderTypeMeta, ref, route } from './meta'

const routeApi = getRouteApi('/_authenticated/orders/')

type T = Shape<(typeof ordersMessages)['en']>['list']

const buildColumns = (t: T, label: ReturnType<typeof useEnumLabel>): ColumnDef<Order>[] => [
  {
    id: 'orderRef',
    accessorFn: (o) => ref(o),
    header: ({ column }) => <DataTableColumnHeader column={column} title={t.columns.order} />,
    cell: ({ row }) => (
      <div className='leading-tight'>
        <div className='font-medium'>{ref(row.original)}</div>
        <div className='text-xs text-muted-foreground'>
          {row.original.createdBy && row.original.impersonatedBy
            ? t.createdByImpersonated(row.original.createdBy, row.original.impersonatedBy)
            : (row.original.createdBy ?? '—')}
        </div>
      </div>
    ),
    sortingFn: (a, b) => a.original.id - b.original.id,
  },
  {
    accessorKey: 'orderType',
    header: t.columns.type,
    filterFn: facetFilter,
    cell: ({ row }) => {
      const m = orderTypeMeta[row.original.orderType]
      return (
        <span className='flex items-center gap-2'>
          <m.icon className='size-4 text-muted-foreground' /> {label(row.original.orderType)}
        </span>
      )
    },
  },
  {
    id: 'route',
    header: t.columns.route,
    accessorFn: (o) => route(o),
    cell: ({ getValue }) => <span className='font-mono text-xs'>{getValue<string>()}</span>,
  },
  {
    accessorKey: 'quantity',
    header: ({ column }) => <DataTableColumnHeader column={column} title={t.columns.amount} className='justify-end' />,
    meta: { className: 'text-end tabular-nums' },
    cell: ({ row }) => legsSummary(row.original),
  },
  {
    accessorKey: 'status',
    header: t.columns.status,
    filterFn: facetFilter,
    cell: ({ row }) => (
      <span className='flex items-center gap-1.5'>
        <StatusBadge value={row.original.status} />
        {awaitingApproval(row.original) && (
          <Badge variant='outline' className='border-amber-500/40 text-amber-700 dark:text-amber-400'>
            {t.needsApproval}
          </Badge>
        )}
        {row.original.reasonCode && (
          <Badge variant='outline' className='font-mono'>
            {row.original.reasonCode}
          </Badge>
        )}
      </span>
    ),
  },
  {
    accessorKey: 'category',
    header: t.columns.category,
    cell: ({ getValue }) => <span className='text-muted-foreground'>{label(getValue<string>())}</span>,
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => <DataTableColumnHeader column={column} title={t.columns.created} />,
    cell: ({ getValue }) => <span className='text-muted-foreground'>{relative(getValue<string>())}</span>,
  },
]

export function Orders() {
  const search = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const { data, isLoading } = useOrders()
  const all = useMemo(() => data ?? [], [data])
  const t = useMessages(ordersMessages).list
  const label = useEnumLabel()
  const columns = useMemo(() => buildColumns(t, label), [t, label])

  const counters = [
    { label: t.counters.drafts, value: all.filter((o) => o.status === 'DRAFT').length, icon: ArrowLeftRight },
    { label: t.counters.awaitingApproval, value: all.filter(awaitingApproval).length, icon: Hourglass },
    { label: t.counters.inFlight, value: all.filter(inFlight).length, icon: Loader },
    {
      label: t.counters.returnedRejected,
      value: all.filter((o) => ['RETURNED', 'REJECTED', 'FAILED'].includes(o.status)).length,
      icon: ArrowDownToLine,
    },
  ]

  return (
    <>
      <AppHeader />
      <Main>
        <PageTitle
          title={t.title}
          description={t.description}
        >
          <Button variant='outline' onClick={() => navigate({ search: { create: 'ach' } })}>
            <ArrowDownToLine /> {t.achTransfer}
          </Button>
          <Button asChild>
            <Link to='/orders/new'>
              <Plus /> {t.newJournal}
            </Link>
          </Button>
        </PageTitle>

        <div className='mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4'>
          {counters.map((c) => (
            <Card key={c.label} className='py-3'>
              <CardContent className='flex items-center gap-3 px-4'>
                <span className='flex size-9 items-center justify-center rounded-md bg-muted'>
                  <c.icon className='size-4' />
                </span>
                <span>
                  <span className='block text-xl font-semibold tabular-nums'>{c.value}</span>
                  <span className='text-xs text-muted-foreground'>{c.label}</span>
                </span>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTable
          columns={columns}
          data={all}
          loading={isLoading}
          searchPlaceholder={t.searchPlaceholder}
          initialSorting={[{ id: 'orderRef', desc: true }]}
          pageSize={12}
          onRowClick={(o) => navigate({ to: '/orders/$orderId', params: { orderId: String(o.id) } })}
          filters={[
            {
              columnId: 'status',
              title: t.columns.status,
              options: ORDER_STATUSES.map((s) => ({ label: label(s), value: s })),
            },
            {
              columnId: 'orderType',
              title: t.columns.type,
              options: Object.entries(orderTypeMeta).map(([value, m]) => ({
                value,
                label: label(value),
                icon: m.icon,
              })),
            },
          ]}
        />
      </Main>

      <CreateOrderDialog
        key={`${search.create ?? 'closed'}-${search.accountId ?? ''}`}
        open={search.create === 'ach'}
        kind='ach'
        defaultAccountId={search.accountId}
        onOpenChange={(open) => !open && navigate({ search: {} })}
      />
    </>
  )
}
