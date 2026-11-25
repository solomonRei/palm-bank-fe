import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { Clock, Scale } from 'lucide-react'
import { Cell, Pie, PieChart } from 'recharts'
import { useCash, useDrift, useValuation } from '@/lib/api/hooks'
import type { Position } from '@/lib/api/types'
import { date, dateTime, money, num, pct } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable } from '@/components/data-table'
import { StatusBadge } from '@/components/status-badge'

const colors = [
  'var(--chart-1)',
  'var(--color-sky-500)',
  'var(--color-violet-500)',
  'var(--color-amber-500)',
  'var(--color-rose-500)',
  'var(--color-teal-400)',
  'var(--color-indigo-400)',
  'var(--color-lime-500)',
  'var(--color-orange-400)',
  'var(--color-slate-400)',
]

export function PortfolioTab({ accountId }: { accountId: number }) {
  const [basis, setBasis] = useState<'LAST' | 'EOD'>('LAST')
  const t = useMessages(accounts).portfolio
  const label = useEnumLabel()
  const { data: valuation, isLoading } = useValuation(accountId, basis)
  const { data: cash } = useCash(accountId)
  const { data: drift } = useDrift(accountId)

  const positions = (valuation?.positions ?? []).filter((p) => p.quantity !== 0)
  const total = Object.values(valuation?.totalsByCurrency ?? {}).reduce((a, b) => a + b, 0)
  const slices = positions
    .filter((p) => p.marketValue > 0)
    .sort((a, b) => b.marketValue - a.marketValue)
    .map((p) => ({ name: p.assetCode, value: p.marketValue }))

  const columns: ColumnDef<Position>[] = [
    {
      accessorKey: 'assetCode',
      header: t.asset,
      cell: ({ row }) => (
        <span className='flex items-center gap-2'>
          {row.original.assetType === 'SECURITY' ? (
            <Link to='/market/$code' params={{ code: row.original.assetCode }} className='font-medium hover:underline'>
              {row.original.assetCode}
            </Link>
          ) : (
            <span className='font-medium'>{row.original.assetCode}</span>
          )}
          <span className='text-xs text-muted-foreground'>{label(row.original.assetType).toLowerCase()}</span>
        </span>
      ),
    },
    { accessorKey: 'quantity', header: t.quantity, meta: { className: 'text-end tabular-nums' }, cell: ({ getValue }) => num(getValue<number>()) },
    {
      accessorKey: 'price',
      header: basis === 'EOD' ? t.eodPrice : t.lastPrice,
      meta: { className: 'text-end tabular-nums' },
      cell: ({ row }) => (
        <span title={row.original.priceDate ? t.asOf(row.original.priceDate) : undefined}>
          {money(row.original.price, row.original.currency)}
        </span>
      ),
    },
    {
      accessorKey: 'marketValue',
      header: t.marketValue,
      meta: { className: 'text-end tabular-nums font-medium' },
      cell: ({ row }) => money(row.original.marketValue, row.original.currency),
    },
    {
      id: 'weight',
      header: t.weight,
      meta: { className: 'text-end tabular-nums w-28' },
      cell: ({ row }) => {
        const w = total ? (row.original.marketValue / total) * 100 : 0
        return (
          <div className='flex items-center justify-end gap-2'>
            <div className='h-1.5 w-12 overflow-hidden rounded-full bg-muted'>
              <div className='h-full rounded-full bg-primary' style={{ width: `${Math.min(100, w)}%` }} />
            </div>
            {pct(w, 1)}
          </div>
        )
      },
    },
  ]

  return (
    <div className='grid gap-4 lg:grid-cols-3'>
      <Card className='lg:col-span-2'>
        <CardHeader className='flex flex-row items-start justify-between gap-4'>
          <div className='space-y-1.5'>
            <CardTitle>{t.holdings}</CardTitle>
            <CardDescription>
              {basis === 'EOD' ? t.valuedEod : t.valuedLast}
            </CardDescription>
          </div>
          <Tabs value={basis} onValueChange={(v) => setBasis(v as 'LAST' | 'EOD')}>
            <TabsList>
              <TabsTrigger value='LAST'>{t.last}</TabsTrigger>
              <TabsTrigger value='EOD'>EOD</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className='mb-4 text-3xl font-bold tabular-nums'>
            {isLoading ? <Skeleton className='h-9 w-40' /> : money(total)}
          </div>
          <DataTable
            columns={columns}
            data={positions}
            loading={isLoading}
            toolbar={false}
            pageSize={20}
            initialSorting={[{ id: 'marketValue', desc: true }]}
            emptyText={t.noPositions}
          />
        </CardContent>
      </Card>

      <div className='space-y-4'>
        <Card>
          <CardHeader>
            <CardTitle>{t.allocation}</CardTitle>
          </CardHeader>
          <CardContent>
            {slices.length ? (
              <>
                <ChartContainer config={{}} className='mx-auto aspect-square h-52'>
                  <PieChart>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          hideLabel
                          formatter={(v, n) => (
                            <span className='flex w-full justify-between gap-4'>
                              <span>{n}</span>
                              <span className='font-mono'>{money(Number(v))}</span>
                            </span>
                          )}
                        />
                      }
                    />
                    <Pie data={slices} dataKey='value' nameKey='name' innerRadius={55} strokeWidth={3}>
                      {slices.map((s, i) => (
                        <Cell key={s.name} fill={colors[i % colors.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className='mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs'>
                  {slices.map((s, i) => (
                    <span key={s.name} className='flex items-center gap-1.5'>
                      <span className='size-2 rounded-sm' style={{ background: colors[i % colors.length] }} />
                      {s.name}
                      <span className='ms-auto text-muted-foreground tabular-nums'>{pct((s.value / total) * 100, 1)}</span>
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className='text-sm text-muted-foreground'>{t.nothingHeld}</p>
            )}
          </CardContent>
        </Card>

        {(cash ?? []).map((c) => (
          <Card key={c.currency}>
            <CardHeader>
              <CardTitle>{t.cashTitle(c.currency)}</CardTitle>
              <CardDescription>{t.cashDesc}</CardDescription>
            </CardHeader>
            <CardContent className='space-y-2 text-sm'>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>{t.cash}</span>
                <span className='font-semibold tabular-nums'>{money(c.cash, c.currency)}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>{t.withdrawable}</span>
                <span className='font-semibold text-primary tabular-nums'>{money(c.withdrawable, c.currency)}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>{t.pendingIn}</span>
                <span className='tabular-nums'>{money(c.pendingIncoming, c.currency)}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>{t.pendingOut}</span>
                <span className='tabular-nums'>{money(c.pendingOutgoing, c.currency)}</span>
              </div>
              {c.holds.length > 0 && (
                <div className='space-y-1 rounded-md bg-amber-500/10 p-2'>
                  {c.holds.map((h) => (
                    <div key={h.transactionId} className='flex items-center gap-2 text-xs'>
                      <Clock className='size-3.5 text-amber-600' />
                      {t.hold(money(h.amount, c.currency), dateTime(h.releaseAt))}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {drift && (
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center justify-between'>
                {t.model(drift.modelName)}
                <StatusBadge value={drift.rebalanceRequired ? 'WARNING' : 'COMPLETED'} label={drift.rebalanceRequired ? t.drifted : t.inBand} />
              </CardTitle>
              <CardDescription>
                {t.driftDesc(pct(drift.maxAbsoluteDriftPp, 1), date(drift.evaluatedAt))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant={drift.rebalanceRequired ? 'default' : 'outline'} className={cn('w-full')} asChild>
                <Link to='/rebalance' search={{ accountId }}>
                  <Scale /> {t.openRebalancing}
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
