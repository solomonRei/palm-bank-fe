import { Link, useNavigate } from '@tanstack/react-router'
import {
  Activity,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Hourglass,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { useAlertSummary, useAlerts, useOrders, useQuotes, useStatistics } from '@/lib/api/hooks'
import { ORDER_STATUSES } from '@/lib/api/types'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { dashboard } from '@/i18n/messages/dashboard'
import { money, pct, relative } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { AppHeader, PageTitle } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatCard } from '@/components/stat-card'
import { StatusBadge } from '@/components/status-badge'
import { awaitingApproval, inFlight, orderTypeMeta, ref, route } from '@/features/orders/meta'

const statusColor: Record<string, string> = {
  DRAFT: 'var(--color-slate-400)',
  ELIGIBLE: 'var(--color-sky-500)',
  INELIGIBLE: 'var(--color-rose-400)',
  QUEUED: 'var(--color-violet-500)',
  PROCESSING: 'var(--color-amber-500)',
  COMPLETED: 'var(--color-emerald-500)',
  REJECTED: 'var(--color-red-500)',
  RETURNED: 'var(--color-red-600)',
  CANCELED: 'var(--color-slate-300)',
  FAILED: 'var(--color-red-700)',
}

const typeColor = [
  'var(--chart-1)',
  'var(--color-sky-500)',
  'var(--color-violet-500)',
  'var(--color-amber-500)',
]

export function Dashboard() {
  const navigate = useNavigate()
  const { data: orders, isLoading: ordersLoading } = useOrders()
  const { data: stats, isLoading: statsLoading } = useStatistics()
  const { data: summary, isLoading: summaryLoading } = useAlertSummary()
  const { data: alerts } = useAlerts({ status: 'OPEN' })
  const { data: quotes, isLoading: quotesLoading } = useQuotes()
  const t = useMessages(dashboard)
  const enumText = useEnumLabel()

  const all = orders ?? []
  const byStatus = ORDER_STATUSES.map((s) => ({
    status: s,
    label: enumText(s),
    count: all.filter((o) => o.status === s).length,
  })).filter((r) => r.count > 0)
  const byType = Object.entries(orderTypeMeta)
    .map(([type]) => ({
      type,
      label: enumText(type),
      count: all.filter((o) => o.orderType === type).length,
    }))
    .filter((r) => r.count > 0)
  const pending = all.filter(awaitingApproval)
  const flying = all.filter(inFlight)
  const passRate =
    stats && stats.eligibilityChecks > 0 ? (stats.eligible / stats.eligibilityChecks) * 100 : null
  const securities = (quotes ?? []).filter((q) => q.code !== 'USD' && q.code !== 'EUR')

  return (
    <>
      <AppHeader />
      <Main>
        <PageTitle
          title={t.title}
          description={t.description}
        >
          <Button asChild>
            <Link to='/orders/new'>
              {t.newOrder}
            </Link>
          </Button>
        </PageTitle>

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <StatCard
            title={t.stats.orders}
            icon={Activity}
            loading={ordersLoading}
            value={all.length}
            hint={t.stats.ordersHint(all.filter((o) => o.status === 'COMPLETED').length, flying.length)}
          />
          <StatCard
            title={t.stats.awaitingApproval}
            icon={Hourglass}
            loading={ordersLoading}
            value={pending.length}
            hint={t.stats.awaitingHint}
          />
          <StatCard
            title={t.stats.passRate}
            icon={ShieldCheck}
            loading={statsLoading}
            value={passRate == null ? '—' : pct(passRate, 1)}
            hint={stats && t.stats.passRateHint(stats.eligible, stats.eligibilityChecks)}
          />
          <StatCard
            title={t.stats.openAlerts}
            icon={BellRing}
            loading={summaryLoading}
            value={summary?.open ?? 0}
            hint={
              <span className='flex gap-2'>
                <span className='text-red-600 dark:text-red-400'>
                  {t.stats.critical(summary?.bySeverity.CRITICAL ?? 0)}
                </span>
                <span className='text-amber-600 dark:text-amber-400'>
                  {t.stats.warning(summary?.bySeverity.WARNING ?? 0)}
                </span>
              </span>
            }
          />
        </div>

        <div className='mt-4 grid gap-4 lg:grid-cols-7'>
          <Card className='lg:col-span-4'>
            <CardHeader>
              <CardTitle>{t.byStatus}</CardTitle>
              <CardDescription>{t.byStatusDesc}</CardDescription>
            </CardHeader>
            <CardContent className='ps-0'>
              {ordersLoading ? (
                <Skeleton className='mx-6 h-64' />
              ) : (
                <ChartContainer config={{ count: { label: t.chartOrders } }} className='h-64 w-full'>
                  <BarChart data={byStatus} margin={{ left: 0, right: 12 }}>
                    <CartesianGrid vertical={false} strokeDasharray='3 3' />
                    <XAxis dataKey='label' tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
                    <ChartTooltip cursor={{ fillOpacity: 0.3 }} content={<ChartTooltipContent hideIndicator />} />
                    <Bar dataKey='count' radius={[6, 6, 0, 0]}>
                      {byStatus.map((r) => (
                        <Cell key={r.status} fill={statusColor[r.status]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <Card className='lg:col-span-3'>
            <CardHeader>
              <CardTitle>{t.orderMix}</CardTitle>
              <CardDescription>{t.orderMixDesc}</CardDescription>
            </CardHeader>
            <CardContent className='flex flex-col items-center gap-6 sm:flex-row'>
              <ChartContainer config={{}} className='aspect-square h-48'>
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey='label' hideLabel />} />
                  <Pie data={byType} dataKey='count' nameKey='label' innerRadius={48} strokeWidth={4}>
                    {byType.map((r, i) => (
                      <Cell key={r.type} fill={typeColor[i % typeColor.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <ul className='w-full flex-1 space-y-3 text-sm'>
                {byType.map((r, i) => {
                  const Icon = orderTypeMeta[r.type as keyof typeof orderTypeMeta].icon
                  return (
                    <li key={r.type} className='flex items-center gap-2'>
                      <span className='size-2.5 rounded-sm' style={{ background: typeColor[i % typeColor.length] }} />
                      <Icon className='size-4 text-muted-foreground' />
                      <span className='flex-1 whitespace-nowrap'>{r.label}</span>
                      <span className='font-medium tabular-nums'>{r.count}</span>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card className='mt-4'>
          <CardHeader className='flex flex-row items-center justify-between'>
            <div className='space-y-1.5'>
              <CardTitle>{t.market}</CardTitle>
              <CardDescription>{t.marketDesc}</CardDescription>
            </div>
            <Button variant='ghost' size='sm' asChild>
              <Link to='/market'>
                {t.allQuotes} <ArrowRight className='size-4' />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className='flex gap-3 overflow-x-auto pb-1'>
              {quotesLoading &&
                Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className='h-20 w-36 shrink-0' />)}
              {securities.map((q) => {
                const up = (q.changePct ?? 0) >= 0
                return (
                  <Link
                    key={q.code}
                    to='/market/$code'
                    params={{ code: q.code }}
                    className='w-36 shrink-0 rounded-lg border p-3 transition-colors hover:bg-accent'
                  >
                    <div className='flex items-center justify-between'>
                      <span className='font-semibold'>{q.code}</span>
                      {up ? (
                        <TrendingUp className='size-4 text-emerald-600' />
                      ) : (
                        <TrendingDown className='size-4 text-red-600' />
                      )}
                    </div>
                    <div className='mt-1 text-lg font-semibold tabular-nums'>{money(q.lastPrice, q.currency)}</div>
                    <div
                      className={cn(
                        'text-xs tabular-nums',
                        up ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      )}
                    >
                      {pct(q.changePct, 2, true)}{' '}
                      <span className='text-muted-foreground'>EOD {money(q.eodClose, q.currency)}</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <div className='mt-4 grid gap-4 lg:grid-cols-2'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between'>
              <div className='space-y-1.5'>
                <CardTitle>{t.recentOrders}</CardTitle>
                <CardDescription>{t.newestFirst}</CardDescription>
              </div>
              <Button variant='ghost' size='sm' asChild>
                <Link to='/orders'>
                  {t.allOrders} <ArrowRight className='size-4' />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className='space-y-1'>
              {all.slice(0, 7).map((o) => {
                const Icon = orderTypeMeta[o.orderType].icon
                return (
                  <button
                    key={o.id}
                    onClick={() => navigate({ to: '/orders/$orderId', params: { orderId: String(o.id) } })}
                    className='flex w-full items-center gap-3 rounded-md px-2 py-2 text-start hover:bg-accent'
                  >
                    <span className='flex size-8 items-center justify-center rounded-md bg-muted'>
                      <Icon className='size-4' />
                    </span>
                    <span className='flex-1 leading-tight'>
                      <span className='block text-sm font-medium'>
                        {ref(o)} · {o.assetCode === 'USD' ? money(o.quantity) : `${o.quantity} ${o.assetCode}`}
                      </span>
                      <span className='text-xs text-muted-foreground'>
                        {route(o)} · {relative(o.createdAt)}
                      </span>
                    </span>
                    <StatusBadge value={o.status} />
                  </button>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between'>
              <div className='space-y-1.5'>
                <CardTitle>{t.openAlerts}</CardTitle>
                <CardDescription>{t.openAlertsDesc}</CardDescription>
              </div>
              <Button variant='ghost' size='sm' asChild>
                <Link to='/alerts'>
                  {t.allAlerts} <ArrowRight className='size-4' />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className='space-y-1'>
              {(alerts ?? []).length === 0 && (
                <p className='flex items-center gap-2 py-6 text-sm text-muted-foreground'>
                  <CheckCircle2 className='size-4 text-emerald-600' /> {t.nothing}
                </p>
              )}
              {(alerts ?? []).slice(0, 7).map((a) => (
                <Link
                  key={a.id}
                  to='/alerts'
                  search={{ id: a.id }}
                  className='flex items-start gap-3 rounded-md px-2 py-2 hover:bg-accent'
                >
                  <StatusBadge value={a.severity} className='mt-0.5' />
                  <span className='flex-1 leading-tight'>
                    <span className='block text-sm font-medium'>{a.title}</span>
                    <span className='line-clamp-1 text-xs text-muted-foreground'>{a.message}</span>
                  </span>
                  <span className='text-xs whitespace-nowrap text-muted-foreground'>{relative(a.createdAt)}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}
