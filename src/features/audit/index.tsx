import { useNavigate } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { CheckCircle2, ListChecks, ShieldX, ThumbsUp, Zap } from 'lucide-react'
import { Bar, BarChart, XAxis, YAxis } from 'recharts'
import { useAudit, useStatistics } from '@/lib/api/hooks'
import type { AuditEvent } from '@/lib/api/types'
import { dateTime } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { DataTable, facetFilter } from '@/components/data-table'
import { AppHeader, PageTitle } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatCard } from '@/components/stat-card'
import { useMessages, type Shape } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { audit } from '@/i18n/messages/audit'

type T = Shape<(typeof audit)['en']>

/** Translated audit action: "ELIGIBILITY_CHECKED:ELIGIBLE" → event label + decision label. */
function useActionLabel() {
  const t = useMessages(audit)
  const label = useEnumLabel()
  return (action: string) => {
    const [type, decision] = action.split(':')
    const base = (t.actions as Record<string, string>)[type] ?? label(type)
    return decision ? `${base}: ${label(decision)}` : base
  }
}

const getColumns = (t: T, actionLabel: (action: string) => string): ColumnDef<AuditEvent>[] => [
  { accessorKey: 'id', header: '#', cell: ({ getValue }) => <span className='tabular-nums text-muted-foreground'>{getValue<number>()}</span> },
  { accessorKey: 'transferId', header: t.columns.order, cell: ({ getValue }) => <span className='font-medium'>ORD-{getValue<number>()}</span> },
  {
    accessorKey: 'action',
    header: t.columns.action,
    filterFn: facetFilter,
    cell: ({ getValue }) => <Badge variant='outline' className='text-[10px]' title={getValue<string>()}>{actionLabel(getValue<string>())}</Badge>,
  },
  { accessorKey: 'description', header: t.columns.description, cell: ({ getValue }) => <span className='line-clamp-2 max-w-2xl'>{getValue<string>()}</span> },
  { accessorKey: 'occurredAt', header: t.columns.when, cell: ({ getValue }) => <span className='whitespace-nowrap text-muted-foreground'>{dateTime(getValue<string>())}</span> },
]

export function Audit() {
  const navigate = useNavigate()
  const t = useMessages(audit)
  const label = useEnumLabel()
  const actionLabel = useActionLabel()
  const { data, isLoading } = useAudit()
  const { data: stats, isLoading: sLoading } = useStatistics()
  const actions = [...new Set((data ?? []).map((e) => e.action))]
  const byAsset = Object.entries(stats?.checksByAssetType ?? {}).map(([k, v]) => ({ k, v }))

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <PageTitle title={t.title} description={t.description} />
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-5'>
          <StatCard title={t.stats.created} icon={Zap} loading={sLoading} value={stats?.transfersCreated ?? 0} />
          <StatCard title={t.stats.checks} icon={ListChecks} loading={sLoading} value={stats?.eligibilityChecks ?? 0} hint={t.stats.eligible(stats?.eligible ?? 0)} />
          <StatCard title={t.stats.ineligible} icon={ShieldX} loading={sLoading} value={stats?.ineligible ?? 0} />
          <StatCard title={t.stats.approved} icon={ThumbsUp} loading={sLoading} value={stats?.approved ?? 0} />
          <StatCard title={t.stats.executed} icon={CheckCircle2} loading={sLoading} value={stats?.executed ?? 0} hint={t.stats.rejectedAtExecution(stats?.executionRejected ?? 0)} />
        </div>
        <div className='grid gap-4 lg:grid-cols-4'>
          <Card className='lg:col-span-1'>
            <CardHeader>
              <CardTitle>{t.byAsset}</CardTitle>
              <CardDescription>{t.byAssetDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={{ v: { label: t.checks } }} className='h-48 w-full'>
                <BarChart data={byAsset} layout='vertical' margin={{ left: 8 }}>
                  <XAxis type='number' hide />
                  <YAxis type='category' dataKey='k' tickLine={false} axisLine={false} width={72} fontSize={12} tickFormatter={(v: string) => label(v)} />
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <Bar dataKey='v' fill='var(--chart-1)' radius={4} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <div className='lg:col-span-3'>
            <DataTable
              columns={getColumns(t, actionLabel)}
              data={data}
              loading={isLoading}
              searchPlaceholder={t.searchPlaceholder}
              pageSize={12}
              initialSorting={[{ id: 'id', desc: true }]}
              onRowClick={(e) => navigate({ to: '/orders/$orderId', params: { orderId: String(e.transferId) } })}
              filters={[{ columnId: 'action', title: t.columns.action, options: actions.map((a) => ({ value: a, label: actionLabel(a) })) }]}
            />
          </div>
        </div>
      </Main>
    </>
  )
}
