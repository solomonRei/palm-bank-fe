import { useMemo, useState } from 'react'
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, Loader2, Play } from 'lucide-react'
import { toast } from 'sonner'
import { useMessages } from '@/i18n'
import { newOrder } from '@/i18n/messages/new-order'
import { errorMessage, orders } from '@/lib/api/client'
import { useAccounts, useCash, useValuation } from '@/lib/api/hooks'
import { cn } from '@/lib/utils'
import { useEffectiveUsername } from '@/stores/session-store'
import { Button } from '@/components/ui/button'
import { AppHeader } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { ref } from '../meta'
import { type Chosen, type Line, owners, reviewState, useLineChecks } from './lib'
import { AssetsStep, DestinationStep, ReviewStep, SourceStep, SourceSummary } from './steps'

const routeApi = getRouteApi('/_authenticated/orders/new')

type Step = 0 | 1 | 2 | 3

/** Holdings of an account that a journal can move: withdrawable cash per currency plus securities. */
function useLines(accountId?: number) {
  const valuation = useValuation(accountId ?? 0, 'LAST')
  const cash = useCash(accountId ?? 0)
  const lines = useMemo<Line[]>(() => {
    if (!accountId) return []
    const out: Line[] = (cash.data ?? [])
      .filter((c) => c.cash > 0)
      .map((c) => ({
        assetCode: c.currency,
        assetType: 'CASH',
        held: c.cash,
        available: Math.max(0, c.withdrawable),
        price: 1,
        currency: c.currency,
      }))
    ;(valuation.data?.positions ?? [])
      .filter((p) => p.assetType === 'SECURITY' && p.quantity > 0)
      .forEach((p) =>
        out.push({
          assetCode: p.assetCode,
          assetType: 'SECURITY',
          held: p.quantity,
          available: p.quantity,
          price: p.price,
          currency: p.currency,
        })
      )
    return out
  }, [accountId, cash.data, valuation.data])
  return { lines, loading: !!accountId && (valuation.isLoading || cash.isLoading) }
}

function Stepper({ step, labels }: { step: Step; labels: string[] }) {
  return (
    <ol className='flex flex-wrap items-center gap-2'>
      {labels.map((l, i) => (
        <li key={l} className='flex items-center gap-2'>
          <span
            className={cn(
              'flex size-7 items-center justify-center rounded-full border text-xs font-semibold',
              i < step && 'border-primary bg-primary text-primary-foreground',
              i === step && 'border-primary text-primary ring-2 ring-primary/30',
              i > step && 'text-muted-foreground'
            )}
          >
            {i < step ? <Check className='size-4' /> : i + 1}
          </span>
          <span className={cn('text-sm', i === step ? 'font-semibold' : 'text-muted-foreground')}>{l}</span>
          {i < labels.length - 1 && <span className='mx-1 h-px w-8 bg-border' />}
        </li>
      ))}
    </ol>
  )
}

export function NewOrder() {
  const t = useMessages(newOrder)
  const search = routeApi.useSearch()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const operator = useEffectiveUsername()
  const { data: accounts = [] } = useAccounts()

  const [step, setStep] = useState<Step>(0)
  const [fromId, setFromId] = useState<number | undefined>(search.accountId)
  const [toId, setToId] = useState<number>()
  const [qty, setQty] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<Record<string, boolean>>({})
  const [creating, setCreating] = useState(false)

  const from = accounts.find((a) => a.id === fromId)
  const to = accounts.find((a) => a.id === toId)
  const { lines, loading: linesLoading } = useLines(fromId)

  const chosen: Chosen[] = lines
    .filter((l) => picked[l.assetCode] && Number(qty[l.assetCode]) > 0)
    .map((l) => ({ line: l, quantity: Number(qty[l.assetCode]) }))
  const assetsValid = chosen.length > 0 && chosen.every((c) => c.quantity <= c.line.available)

  const checks = useLineChecks(fromId ?? 0, toId ?? 0, step === 3 ? chosen : [])

  const pickFrom = (id: number) => {
    if (id !== fromId) {
      setToId(undefined)
      setQty({})
      setPicked({})
    }
    setFromId(id)
  }
  const pickTo = (id: number) => setToId(id)

  /** One order; each chosen asset becomes one of its transactions. */
  async function createOrder() {
    if (!fromId || !toId || !chosen.length) return
    setCreating(true)
    try {
      const order = await orders.createJournal(
        chosen.length === 1
          ? { fromAccountId: fromId, toAccountId: toId, assetCode: chosen[0].line.assetCode, quantity: chosen[0].quantity, createdBy: operator }
          : {
              fromAccountId: fromId,
              toAccountId: toId,
              legs: chosen.map((c) => ({ assetCode: c.line.assetCode, quantity: c.quantity })),
              createdBy: operator,
            }
      )
      await orders.eligibility(order.id).catch(() => undefined)
      qc.invalidateQueries({ queryKey: ['orders'] })
      toast.success(t.review.created(ref(order)))
      navigate({ to: '/orders/$orderId', params: { orderId: String(order.id) } })
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setCreating(false)
    }
  }

  const labels = [t.steps.source, t.steps.destination, t.steps.assets, t.steps.review]
  const review = reviewState(checks)
  const canNext = [!!from, !!to, assetsValid, !creating && (review === 'eligible' || review === 'documents')][step]

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <Button variant='ghost' size='sm' className='-ms-2' asChild>
          <Link to='/orders'>
            <ArrowLeft /> {t.review.toOrders}
          </Link>
        </Button>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>{t.title}</h1>
          <p className='text-muted-foreground'>{t.description}</p>
        </div>

        <>
            <Stepper step={step} labels={labels} />

            {step > 0 && from && (
              <div className='flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border bg-card px-4 py-2 text-sm'>
                <span className='text-muted-foreground'>{t.steps.source}:</span>
                <span className='font-medium'>
                  #{from.id} {owners(from)}
                </span>
                <SourceSummary accountId={from.id} />
                {step > 1 && to && (
                  <>
                    <ArrowRight className='size-4 text-muted-foreground' />
                    <span className='font-medium'>
                      #{to.id} {owners(to)}
                    </span>
                  </>
                )}
                <Button variant='link' size='sm' className='ms-auto h-auto p-0' onClick={() => setStep(0)}>
                  {t.nav.change}
                </Button>
              </div>
            )}

            {step === 0 && <SourceStep value={fromId} onChange={pickFrom} />}
            {step === 1 && from && <DestinationStep from={from} value={toId} onChange={pickTo} />}
            {step === 2 && from && to && (
              <AssetsStep
                from={from}
                to={to}
                lines={lines}
                loading={linesLoading}
                qty={qty}
                onQty={(code, v) => setQty((s) => ({ ...s, [code]: v }))}
                picked={picked}
                onPick={(code, v) => setPicked((s) => ({ ...s, [code]: v }))}
              />
            )}
            {step === 3 && from && to && <ReviewStep from={from} to={to} chosen={chosen} checks={checks} />}

            <div className='sticky bottom-0 flex items-center gap-2 border-t bg-background/95 py-3 backdrop-blur'>
              {step === 0 ? (
                <Button variant='ghost' asChild>
                  <Link to='/orders'>{t.nav.cancel}</Link>
                </Button>
              ) : (
                <Button variant='outline' onClick={() => setStep((s) => (s - 1) as Step)} disabled={creating}>
                  <ArrowLeft /> {t.nav.back}
                </Button>
              )}
              <div className='ms-auto'>
                {step < 3 ? (
                  <Button disabled={!canNext} onClick={() => setStep((s) => (s + 1) as Step)}>
                    {step === 0 ? (
                      <>
                        <Play /> {t.nav.start}
                      </>
                    ) : (
                      <>
                        {t.nav.next} <ArrowRight />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button disabled={!canNext} onClick={createOrder}>
                    {creating ? <Loader2 className='animate-spin' /> : <Check />}{' '}
                    {creating ? t.review.creating : t.review.create(chosen.length)}
                  </Button>
                )}
              </div>
            </div>
        </>
      </Main>
    </>
  )
}
