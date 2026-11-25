import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { MoonStar } from 'lucide-react'
import { Area, AreaChart } from 'recharts'
import { portfolio } from '@/lib/api/client'
import { useApiMutation, useAssets, useBars, useQuotes } from '@/lib/api/hooks'
import type { Quote } from '@/lib/api/types'
import { date, money, pct, relative, signed } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChartContainer } from '@/components/ui/chart'
import { DataTable, DataTableColumnHeader } from '@/components/data-table'
import { AppHeader, PageTitle } from '@/components/app-header'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { StatusBadge } from '@/components/status-badge'
import { useMessages } from '@/i18n'
import { market } from '@/i18n/messages/market'

function Sparkline({ code, up }: { code: string; up: boolean }) {
  const { data } = useBars(code)
  if (!data?.length) return <span className='text-xs text-muted-foreground'>—</span>
  const color = up ? 'var(--color-emerald-500)' : 'var(--color-red-500)'
  return (
    <ChartContainer config={{}} className='h-8 w-28'>
      <AreaChart data={data} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
        <defs>
          <linearGradient id={`spark-${code}`} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor={color} stopOpacity={0.35} />
            <stop offset='100%' stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area dataKey='close' type='monotone' stroke={color} strokeWidth={1.5} fill={`url(#spark-${code})`} isAnimationActive={false} />
      </AreaChart>
    </ChartContainer>
  )
}

export function Market() {
  const navigate = useNavigate()
  const t = useMessages(market)
  const { data: quotes, isLoading } = useQuotes()
  const { data: assets } = useAssets()
  const [closeOpen, setCloseOpen] = useState(false)
  const names = new Map((assets ?? []).map((a) => [a.code, a.name]))
  const securities = (quotes ?? []).filter((q) => q.session != null)

  const closeDay = useApiMutation(() => portfolio.closeDay(), {
    invalidate: [['portfolio']],
    success: t.closeDaySuccess,
    onSuccess: () => setCloseOpen(false),
  })

  const columns: ColumnDef<Quote>[] = [
    {
      accessorKey: 'code',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t.columns.symbol} />,
      cell: ({ row }) => (
        <div className='leading-tight'>
          <div className='font-semibold'>{row.original.code}</div>
          <div className='max-w-56 truncate text-xs text-muted-foreground'>{names.get(row.original.code)}</div>
        </div>
      ),
    },
    {
      id: 'trend',
      header: t.columns.trend,
      cell: ({ row }) => <Sparkline code={row.original.code} up={(row.original.changePct ?? 0) >= 0} />,
    },
    {
      accessorKey: 'lastPrice',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t.columns.last} />,
      meta: { className: 'text-end tabular-nums font-medium' },
      cell: ({ row }) => money(row.original.lastPrice, row.original.currency),
    },
    {
      accessorKey: 'changePct',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t.columns.change} />,
      meta: { className: 'text-end tabular-nums' },
      cell: ({ row }) => {
        const up = (row.original.changePct ?? 0) >= 0
        return (
          <span className={cn(up ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
            {signed(row.original.change)} ({pct(row.original.changePct, 2, true)})
          </span>
        )
      },
    },
    {
      accessorKey: 'previousClose',
      header: t.columns.prevClose,
      meta: { className: 'text-end tabular-nums text-muted-foreground' },
      cell: ({ row }) => money(row.original.previousClose, row.original.currency),
    },
    {
      accessorKey: 'eodClose',
      header: t.columns.eodClose,
      meta: { className: 'text-end tabular-nums' },
      cell: ({ row }) => (
        <div className='leading-tight'>
          <div>{money(row.original.eodClose, row.original.currency)}</div>
          <div className='text-xs text-muted-foreground'>{date(row.original.eodDate)}</div>
        </div>
      ),
    },
    {
      accessorKey: 'session',
      header: t.columns.session,
      cell: ({ row }) => (
        <span className='flex items-center gap-2'>
          <StatusBadge value={row.original.session} />
          <span className='text-xs text-muted-foreground'>{relative(row.original.lastTradeAt)}</span>
        </span>
      ),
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
          <Button variant='outline' onClick={() => setCloseOpen(true)}>
            <MoonStar /> {t.closeDay}
          </Button>
        </PageTitle>
        <DataTable
          columns={columns}
          data={securities}
          loading={isLoading}
          searchPlaceholder={t.searchPlaceholder}
          pageSize={20}
          onRowClick={(q) => navigate({ to: '/market/$code', params: { code: q.code } })}
        />
      </Main>
      <ConfirmDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        title={t.confirm.title}
        desc={t.confirm.desc}
        confirmText={t.confirm.confirmText}
        isLoading={closeDay.isPending}
        handleConfirm={() => closeDay.mutate(undefined)}
      />
    </>
  )
}
