import { useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import { ArrowLeft, TrendingDown, TrendingUp } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from 'recharts'
import { useAssets, useBars, useQuotes } from '@/lib/api/hooks'
import { compactMoney, date, dateTime, money, num, pct, shortDate, signed } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AppHeader } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatusBadge } from '@/components/status-badge'
import { useMessages } from '@/i18n'
import { market } from '@/i18n/messages/market'

const routeApi = getRouteApi('/_authenticated/market/$code')

export function MarketDetail() {
  const { code } = routeApi.useParams()
  const m = useMessages(market)
  const t = m.detail
  const { data: quotes } = useQuotes()
  const { data: assets } = useAssets()
  const { data: bars, isLoading } = useBars(code)
  const [series, setSeries] = useState<'close' | 'adjClose'>('close')
  const quote = quotes?.find((q) => q.code === code)
  const asset = assets?.find((a) => a.code === code)
  const up = (quote?.changePct ?? 0) >= 0
  const color = up ? 'var(--color-emerald-500)' : 'var(--color-red-500)'
  const data = (bars ?? []).map((b) => ({ ...b, label: shortDate(b.date) }))
  const closes = data.map((b) => b.close)
  const lo = Math.min(...closes)
  const hi = Math.max(...closes)
  const first = data[0]?.close
  const last = data[data.length - 1]?.close
  const period = first && last ? ((last - first) / first) * 100 : null

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <Button variant='ghost' size='sm' className='-ms-2' asChild>
          <Link to='/market'>
            <ArrowLeft /> {m.title}
          </Link>
        </Button>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2'>
              <h1 className='text-2xl font-bold tracking-tight'>{code}</h1>
              <StatusBadge value={quote?.session} />
              {asset?.exchange && <span className='text-sm text-muted-foreground'>{asset.exchange}</span>}
            </div>
            <p className='text-muted-foreground'>{asset?.name}</p>
          </div>
          {quote && (
            <div className='text-end'>
              <div className='text-3xl font-bold tabular-nums'>{money(quote.lastPrice, quote.currency)}</div>
              <div className={cn('flex items-center justify-end gap-1 text-sm tabular-nums', up ? 'text-emerald-600' : 'text-red-600')}>
                {up ? <TrendingUp className='size-4' /> : <TrendingDown className='size-4' />}
                {t.today(`${signed(quote.change)} (${pct(quote.changePct, 2, true)})`)}
              </div>
              <div className='text-xs text-muted-foreground'>{t.lastTrade(dateTime(quote.lastTradeAt))}</div>
            </div>
          )}
        </div>

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {[
            [t.eodClose, money(quote?.eodClose), date(quote?.eodDate)],
            [t.previousClose, money(quote?.previousClose), t.sessionBeforeEod],
            [t.range, data.length ? `${money(lo)} – ${money(hi)}` : '—', t.dailyBars(data.length)],
            [t.return, pct(period, 2, true), t.firstToLast],
          ].map(([title, v, h]) => (
            <Card key={title} className='gap-1 py-4'>
              <CardHeader className='px-4'>
                <CardDescription>{title}</CardDescription>
              </CardHeader>
              <CardContent className='px-4'>
                <div className='text-xl font-semibold tabular-nums'>{v}</div>
                <div className='text-xs text-muted-foreground'>{h}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className='flex flex-row items-start justify-between'>
            <div className='space-y-1.5'>
              <CardTitle>{t.dailyCloses}</CardTitle>
              <CardDescription>{t.dailyClosesDesc}</CardDescription>
            </div>
            <Tabs value={series} onValueChange={(v) => setSeries(v as 'close')}>
              <TabsList>
                <TabsTrigger value='close'>{t.close}</TabsTrigger>
                <TabsTrigger value='adjClose'>{t.adjClose}</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className='space-y-2 ps-0'>
            {isLoading ? (
              <Skeleton className='mx-6 h-72' />
            ) : data.length === 0 ? (
              <p className='px-6 py-16 text-center text-sm text-muted-foreground'>{t.noBars(code)}</p>
            ) : (
              <>
                <ChartContainer config={{ close: { label: t.close }, adjClose: { label: t.adjClose } }} className='h-72 w-full'>
                  <AreaChart data={data} margin={{ left: 8, right: 16 }}>
                    <defs>
                      <linearGradient id='fill-price' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0%' stopColor={color} stopOpacity={0.3} />
                        <stop offset='100%' stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray='3 3' />
                    <XAxis dataKey='label' tickLine={false} axisLine={false} minTickGap={24} fontSize={12} />
                    <YAxis domain={['auto', 'auto']} tickLine={false} axisLine={false} width={64} tickFormatter={(v) => money(v)} fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(v, n) => (
                      <span className='flex w-full justify-between gap-4'><span>{n === 'adjClose' ? t.adjClose : t.close}</span><span className='font-mono'>{money(Number(v))}</span></span>
                    )} />} />
                    {quote?.eodClose && <ReferenceLine y={quote.eodClose} stroke='var(--muted-foreground)' strokeDasharray='4 4' label={{ value: 'EOD', position: 'insideTopRight', fontSize: 11 }} />}
                    <Area dataKey={series} type='monotone' stroke={color} strokeWidth={2} fill='url(#fill-price)' />
                  </AreaChart>
                </ChartContainer>
                <ChartContainer config={{ volume: { label: t.volume } }} className='h-24 w-full'>
                  <BarChart data={data} margin={{ left: 8, right: 16 }}>
                    <XAxis dataKey='label' hide />
                    <YAxis width={64} tickLine={false} axisLine={false} tickFormatter={(v) => compactMoney(v).replace('$', '')} fontSize={11} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(v) => <span className='font-mono'>{t.shares(num(Number(v), 0))}</span>} />} />
                    <Bar dataKey='volume' fill='var(--muted-foreground)' opacity={0.35} radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </>
            )}
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
