import { useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Calculator, CheckCircle2, Loader2, PlayCircle, Scale, TriangleAlert } from 'lucide-react'
import { portfolio } from '@/lib/api/client'
import { qk, useApiMutation, useDrift, useEvaluations, useModels } from '@/lib/api/hooks'
import type { Execution, Proposal } from '@/lib/api/types'
import { dateTime, money, num, pct, signed } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AppHeader, PageTitle } from '@/components/app-header'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { AccountSelect } from '@/components/pickers/account-select'
import { EmptyState } from '@/components/stat-card'
import { StatusBadge } from '@/components/status-badge'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { rebalance } from '@/i18n/messages/rebalance'

const routeApi = getRouteApi('/_authenticated/rebalance/')

function TradesTable({ result }: { result: Pick<Proposal, 'trades' | 'skipped'> }) {
  const t = useMessages(rebalance)
  const label = useEnumLabel()
  const reasons = t.skipReasons as Record<string, string>
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t.columns.side}</TableHead>
          <TableHead>{t.columns.asset}</TableHead>
          <TableHead className='text-end'>{t.columns.shares}</TableHead>
          <TableHead className='text-end'>{t.columns.price}</TableHead>
          <TableHead className='text-end'>{t.columns.notional}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {result.trades.map((tr) => (
          <TableRow key={tr.side + tr.assetCode}>
            <TableCell><StatusBadge value={tr.side} /></TableCell>
            <TableCell className='font-medium'>{tr.assetCode}</TableCell>
            <TableCell className='text-end tabular-nums'>{num(tr.quantity)}</TableCell>
            <TableCell className='text-end tabular-nums'>{money(tr.price)}</TableCell>
            <TableCell className={cn('text-end font-medium tabular-nums', tr.side === 'SELL' ? 'text-red-600' : 'text-emerald-600')}>
              {tr.side === 'SELL' ? '−' : '+'}
              {money(tr.notional)}
            </TableCell>
          </TableRow>
        ))}
        {result.skipped.map((s) => (
          <TableRow key={'skip' + s.assetCode} className='text-muted-foreground'>
            <TableCell><StatusBadge value='SKIPPED' label={t.skipped[s.side]} /></TableCell>
            <TableCell>{s.assetCode}</TableCell>
            <TableCell colSpan={3} className='text-end text-xs'>{reasons[s.reason] ?? label(s.reason)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function Rebalance() {
  const { accountId = 3 } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const t = useMessages(rebalance)
  const { data: drift, isLoading, error } = useDrift(accountId)
  const { data: models } = useModels()
  const { data: evaluations } = useEvaluations(accountId, !!drift)
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const [execution, setExecution] = useState<Execution | null>(null)
  const [confirm, setConfirm] = useState(false)

  const invalidate = [qk.drift(accountId), qk.evaluations(accountId), ['portfolio', 'valuation'], ['portfolio', 'positions'], ['portfolio', 'cash']]
  const assign = useApiMutation((modelId: number) => portfolio.assignModel(accountId, modelId), {
    invalidate,
    success: t.modelAssigned,
    onSuccess: () => setProposal(null),
  })
  const propose = useApiMutation(() => portfolio.proposal(accountId), {
    onSuccess: (r) => {
      setProposal(r)
      setExecution(null)
    },
  })
  const execute = useApiMutation(() => portfolio.execute(accountId), {
    invalidate: [...invalidate, ['alerts']],
    success: (r) => t.rebalanced(r.trades.length, r.batchRef),
    onSuccess: (r) => {
      setExecution(r)
      setProposal(null)
      setConfirm(false)
    },
  })

  const chartData = (drift?.drifts ?? []).map((d) => ({
    asset: d.assetCode,
    drift: Number(d.driftPp.toFixed(2)),
    actual: d.actualPct,
    target: d.targetPct,
    outside: d.outsideBand,
  }))
  const noModel = !!error

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <PageTitle
          title={t.title}
          description={t.description}
        >
          <div className='w-72'>
            <AccountSelect
              value={accountId}
              filter={(a) => a.accountType !== 'CURRENT'}
              onChange={(id) => {
                setProposal(null)
                setExecution(null)
                navigate({ search: { accountId: id } })
              }}
            />
          </div>
        </PageTitle>

        <Card>
          <CardContent className='flex flex-wrap items-end gap-4'>
            <div className='grid w-64 gap-2'>
              <Label>{t.targetModel}</Label>
              <Select
                value={drift ? String(drift.modelId) : undefined}
                onValueChange={(v) => assign.mutate(Number(v))}
                disabled={assign.isPending}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder={t.assignModel} />
                </SelectTrigger>
                <SelectContent>
                  {(models ?? []).map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {drift &&
              (() => {
                const m = models?.find((x) => x.id === drift.modelId)
                return (
                  m && (
                    <div className='flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground'>
                      <span>{t.band(num(m.absoluteBandPp), num(m.relativeBandPct))}</span>
                      <span>{t.cashTarget(pct(m.cashTargetPct, 1))}</span>
                      <span>{t.minTrade(money(m.minTradeNotional))}</span>
                      <span>{m.allocations.map((a) => `${a.assetCode} ${num(a.targetPct)}%`).join(' · ')}</span>
                    </div>
                  )
                )
              })()}
            <div className='ms-auto flex gap-2'>
              <Button variant='outline' disabled={!drift || propose.isPending} onClick={() => propose.mutate(undefined)}>
                {propose.isPending ? <Loader2 className='animate-spin' /> : <Calculator />} {t.previewTrades}
              </Button>
              <Button disabled={!drift?.rebalanceRequired || execute.isPending} onClick={() => setConfirm(true)}>
                <PlayCircle /> {t.execute}
              </Button>
            </div>
          </CardContent>
        </Card>

        {isLoading && <Skeleton className='h-80 w-full' />}
        {noModel && (
          <EmptyState icon={Scale} title={t.noModelTitle(accountId)}>
            {t.noModelBody}
          </EmptyState>
        )}

        {drift && (
          <>
            {drift.rebalanceRequired ? (
              <Alert className='border-amber-500/40 bg-amber-500/5'>
                <TriangleAlert className='text-amber-600' />
                <AlertTitle>{t.outsideBand}</AlertTitle>
                <AlertDescription>
                  {t.outsideBandDesc(num(drift.maxAbsoluteDriftPp, 2), drift.modelName)}
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className='border-emerald-500/40 bg-emerald-500/5'>
                <CheckCircle2 className='text-emerald-600' />
                <AlertTitle>{t.inBand}</AlertTitle>
                <AlertDescription>{t.inBandDesc}</AlertDescription>
              </Alert>
            )}

            <div className='grid gap-4 lg:grid-cols-3'>
              <Card className='lg:col-span-2'>
                <CardHeader>
                  <CardTitle>{t.driftTitle}</CardTitle>
                  <CardDescription>{t.driftDesc(dateTime(drift.evaluatedAt))}</CardDescription>
                </CardHeader>
                <CardContent className='ps-0'>
                  <ChartContainer config={{ drift: { label: t.driftLabel } }} className='h-72 w-full'>
                    <BarChart data={chartData} margin={{ left: 8, right: 16 }}>
                      <CartesianGrid vertical={false} strokeDasharray='3 3' />
                      <XAxis dataKey='asset' tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} width={40} fontSize={12} tickFormatter={(v) => `${v}`} />
                      <ReferenceLine y={0} stroke='var(--border)' />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(_, __, item) => (
                              <div className='grid gap-0.5 text-xs'>
                                <span>{t.tooltipWeights(pct(item.payload.actual), pct(item.payload.target))}</span>
                                <span className='font-mono'>{signed(item.payload.drift)} {t.pp}</span>
                              </div>
                            )}
                          />
                        }
                      />
                      <Bar dataKey='drift' radius={4}>
                        {chartData.map((d) => (
                          <Cell
                            key={d.asset}
                            fill={d.outside ? (d.drift > 0 ? 'var(--color-red-500)' : 'var(--color-sky-500)') : 'var(--color-emerald-500)'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                  <p className='px-6 text-xs text-muted-foreground'>
                    <span className='text-red-600'>■</span> {t.legend.overweight} · <span className='text-sky-600'>■</span> {t.legend.underweight} ·{' '}
                    <span className='text-emerald-600'>■</span> {t.legend.withinBand}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t.weights}</CardTitle>
                  <CardDescription>{t.total(money(drift.totalValue))}</CardDescription>
                </CardHeader>
                <CardContent className='space-y-3'>
                  <div className='space-y-1'>
                    <div className='flex justify-between text-sm'>
                      <span className='font-medium'>{t.cash}</span>
                      <span className='tabular-nums text-muted-foreground'>
                        {pct(drift.cashPct, 1)} / {pct(drift.cashTargetPct, 1)}
                      </span>
                    </div>
                    <Progress value={Math.min(100, drift.cashPct)} />
                  </div>
                  {drift.drifts.map((d) => (
                    <div key={d.assetCode} className='space-y-1'>
                      <div className='flex justify-between text-sm'>
                        <span className='font-medium'>{d.assetCode}</span>
                        <span className={cn('tabular-nums', d.outsideBand ? 'text-amber-600' : 'text-muted-foreground')}>
                          {pct(d.actualPct, 1)} / {pct(d.targetPct, 1)}
                        </span>
                      </div>
                      <div className='relative'>
                        <Progress
                          value={Math.min(100, d.actualPct)}
                          indicatorClassName={d.outsideBand ? 'bg-amber-500' : undefined}
                        />
                        {d.targetPct > 0 && (
                          <span
                            className='absolute -top-0.5 h-3 w-0.5 rounded bg-foreground'
                            style={{ left: `${Math.min(100, d.targetPct)}%` }}
                            title={t.targetTitle(String(d.targetPct))}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {proposal && (
          <Card>
            <CardHeader>
              <CardTitle>{t.proposedTrades}</CardTitle>
              <CardDescription>
                {t.proposedDesc(money(proposal.cashBefore), money(proposal.cashAfter), money(proposal.cashBuffer))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {proposal.trades.length ? <TradesTable result={proposal} /> : <p className='text-sm text-muted-foreground'>{t.noTrades}</p>}
            </CardContent>
          </Card>
        )}

        {execution && (
          <Card className='border-emerald-500/40'>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <CheckCircle2 className='size-5 text-emerald-600' /> {t.executed(execution.batchRef)}
              </CardTitle>
              <CardDescription>
                {dateTime(execution.executedAt)} · {t.driftAfter(num(execution.driftAfter.maxAbsoluteDriftPp, 2))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TradesTable result={execution} />
            </CardContent>
          </Card>
        )}

        {(evaluations?.length ?? 0) > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>{t.history}</CardTitle>
              <CardDescription>{t.historyDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.columns.trigger}</TableHead>
                    <TableHead>{t.columns.model}</TableHead>
                    <TableHead className='text-end'>{t.columns.value}</TableHead>
                    <TableHead className='text-end'>{t.columns.maxDrift}</TableHead>
                    <TableHead>{t.columns.result}</TableHead>
                    <TableHead className='text-end'>{t.columns.trades}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...evaluations!].reverse().map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className='font-mono text-xs'>{e.trigger}</TableCell>
                      <TableCell>{e.modelName}</TableCell>
                      <TableCell className='text-end tabular-nums'>{money(e.totalValue)}</TableCell>
                      <TableCell className='text-end tabular-nums'>{num(e.maxAbsoluteDriftPp, 2)} {t.pp}</TableCell>
                      <TableCell>
                        <StatusBadge value={e.rebalanceRequired ? 'WARNING' : 'COMPLETED'} label={e.rebalanceRequired ? t.resultRebalance : t.resultInBand} />
                      </TableCell>
                      <TableCell className='text-end tabular-nums'>{e.proposal?.length ?? 0}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </Main>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.confirm.title(accountId)}
        desc={t.confirm.desc}
        confirmText={t.confirm.confirmText}
        isLoading={execute.isPending}
        handleConfirm={() => execute.mutate(undefined)}
      />
    </>
  )
}
