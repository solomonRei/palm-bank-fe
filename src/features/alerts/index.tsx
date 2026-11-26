import { Link, getRouteApi } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { AlertOctagon, BellRing, CheckCheck, Info, Loader2, Send, TriangleAlert } from 'lucide-react'
import { alerts as alertsApi } from '@/lib/api/client'
import { useAlertSummary, useAlerts, useApiMutation } from '@/lib/api/hooks'
import type { Alert } from '@/lib/api/types'
import { dateTime, relative } from '@/lib/format'
import { useEffectiveUsername } from '@/stores/session-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { DataTable, facetFilter } from '@/components/data-table'
import { AppHeader, PageTitle } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatCard } from '@/components/stat-card'
import { StatusBadge } from '@/components/status-badge'
import { useMessages, type Shape } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { alerts as alertsMessages } from '@/i18n/messages/alerts'

const routeApi = getRouteApi('/_authenticated/alerts/')

const severityIcon = { INFO: Info, WARNING: TriangleAlert, CRITICAL: AlertOctagon }

type T = Shape<(typeof alertsMessages)['en']>

/** Translated alert type; unknown types fall back to the shared enum labels. */
function useTypeLabel() {
  const t = useMessages(alertsMessages)
  const label = useEnumLabel()
  return (type: string) => (t.types as Record<string, string>)[type] ?? label(type)
}

const getColumns = (t: T, typeLabel: (type: string) => string): ColumnDef<Alert>[] => [
  {
    accessorKey: 'severity',
    header: t.columns.severity,
    filterFn: facetFilter,
    cell: ({ getValue }) => <StatusBadge value={getValue<string>()} />,
  },
  {
    accessorKey: 'title',
    header: t.columns.alert,
    cell: ({ row }) => (
      <div className='max-w-xl leading-tight'>
        <div className='font-medium'>{row.original.title}</div>
        <div className='line-clamp-1 text-xs text-muted-foreground'>{row.original.message}</div>
      </div>
    ),
  },
  {
    accessorKey: 'type',
    header: t.columns.type,
    filterFn: facetFilter,
    cell: ({ getValue }) => <Badge variant='outline' className='text-[10px]'>{typeLabel(getValue<string>())}</Badge>,
  },
  {
    accessorKey: 'accountId',
    header: t.columns.account,
    cell: ({ getValue }) => (getValue() ? `#${getValue<number>()}` : '—'),
  },
  {
    accessorKey: 'status',
    header: t.columns.status,
    filterFn: facetFilter,
    cell: ({ getValue }) => <StatusBadge value={getValue<string>()} />,
  },
  {
    accessorKey: 'createdAt',
    header: t.columns.raised,
    cell: ({ getValue }) => <span className='whitespace-nowrap text-muted-foreground'>{relative(getValue<string>())}</span>,
  },
]

function AlertSheet({ alert, onClose }: { alert?: Alert; onClose: () => void }) {
  const operator = useEffectiveUsername()
  const t = useMessages(alertsMessages)
  const label = useEnumLabel()
  const typeLabel = useTypeLabel()
  const ack = useApiMutation(() => alertsApi.acknowledge(alert!.id, operator), {
    invalidate: [['alerts']],
    success: t.acknowledged,
  })
  const Icon = alert ? severityIcon[alert.severity] : Info
  return (
    <Sheet open={!!alert} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className='w-full sm:max-w-md'>
        {alert && (
          <>
            <SheetHeader>
              <SheetTitle className='flex items-center gap-2'>
                <Icon className='size-5' /> {alert.title}
              </SheetTitle>
              <SheetDescription>
                #{alert.id} · {typeLabel(alert.type)} · {dateTime(alert.createdAt)}
              </SheetDescription>
            </SheetHeader>
            <div className='space-y-4 px-4 text-sm'>
              <div className='flex flex-wrap gap-2'>
                <StatusBadge value={alert.severity} />
                <StatusBadge value={alert.status} />
              </div>
              <p className='leading-relaxed'>{alert.message}</p>
              <div className='flex flex-wrap gap-2'>
                {alert.accountId && (
                  <Button variant='outline' size='sm' asChild>
                    <Link to='/accounts/$accountId' params={{ accountId: String(alert.accountId) }}>
                      {t.account(alert.accountId)}
                    </Link>
                  </Button>
                )}
                {alert.orderRef && (
                  <Button variant='outline' size='sm' asChild>
                    <Link to='/orders/$orderId' params={{ orderId: alert.orderRef.replace(/\D/g, '') }}>
                      {alert.orderRef}
                    </Link>
                  </Button>
                )}
                {alert.type === 'REBALANCE_REQUIRED' && alert.accountId && (
                  <Button variant='outline' size='sm' asChild>
                    <Link to='/rebalance' search={{ accountId: alert.accountId }}>
                      {t.rebalance}
                    </Link>
                  </Button>
                )}
              </div>
              {alert.acknowledgedBy && (
                <p className='text-muted-foreground'>
                  {t.acknowledgedBy(alert.acknowledgedBy, dateTime(alert.acknowledgedAt))}
                </p>
              )}
              <Separator />
              <div className='space-y-2'>
                <p className='font-medium'>{t.deliveries}</p>
                {(alert.deliveries ?? []).length === 0 && <p className='text-muted-foreground'>{t.notDelivered}</p>}
                {(alert.deliveries ?? []).map((d, i) => (
                  <div key={i} className='flex items-center gap-2 rounded-md border p-2'>
                    <Send className='size-4 text-muted-foreground' />
                    <span className='flex-1'>
                      <span className='font-medium'>{label(d.channel)}</span>{' '}
                      <span className='font-mono text-xs text-muted-foreground'>{d.destination}</span>
                      {d.reason && <span className='block text-xs text-muted-foreground'>{d.reason}</span>}
                    </span>
                    <StatusBadge value={d.status} />
                  </div>
                ))}
              </div>
            </div>
            <SheetFooter>
              {alert.status === 'OPEN' && (
                <Button disabled={ack.isPending} onClick={() => ack.mutate(undefined)}>
                  {ack.isPending ? <Loader2 className='animate-spin' /> : <CheckCheck />} {t.acknowledgeAs(operator)}
                </Button>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

export function Alerts() {
  const { id } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const t = useMessages(alertsMessages)
  const label = useEnumLabel()
  const typeLabel = useTypeLabel()
  const { data, isLoading } = useAlerts()
  const { data: summary, isLoading: sLoading } = useAlertSummary()
  const types = Object.keys(summary?.byType ?? {})

  return (
    <>
      <AppHeader />
      <Main>
        <PageTitle
          title={t.title}
          description={t.description}
        />
        <div className='mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <StatCard title={t.stats.open} icon={BellRing} loading={sLoading} value={summary?.open ?? 0} hint={t.stats.inTotal(summary?.total ?? 0)} />
          <StatCard title={t.stats.critical} icon={AlertOctagon} loading={sLoading} value={summary?.bySeverity.CRITICAL ?? 0} hint={t.stats.criticalHint} />
          <StatCard title={t.stats.warning} icon={TriangleAlert} loading={sLoading} value={summary?.bySeverity.WARNING ?? 0} hint={t.stats.warningHint} />
          <StatCard title={t.stats.info} icon={Info} loading={sLoading} value={summary?.bySeverity.INFO ?? 0} hint={t.stats.infoHint} />
        </div>
        <DataTable
          columns={getColumns(t, typeLabel)}
          data={data}
          loading={isLoading}
          searchPlaceholder={t.searchPlaceholder}
          pageSize={15}
          initialSorting={[{ id: 'createdAt', desc: true }]}
          onRowClick={(a) => navigate({ search: { id: a.id } })}
          filters={[
            { columnId: 'severity', title: t.columns.severity, options: ['CRITICAL', 'WARNING', 'INFO'].map((v) => ({ value: v, label: label(v) })) },
            { columnId: 'status', title: t.columns.status, options: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'].map((v) => ({ value: v, label: label(v) })) },
            { columnId: 'type', title: t.columns.type, options: types.map((v) => ({ value: v, label: typeLabel(v) })) },
          ]}
        />
      </Main>
      <AlertSheet alert={data?.find((a) => a.id === id)} onClose={() => navigate({ search: {} })} />
    </>
  )
}
