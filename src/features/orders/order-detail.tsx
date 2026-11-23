import { useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import {
  ArrowLeft,
  Ban,
  Check,
  CircleDot,
  Loader2,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { orders } from '@/lib/api/client'
import { qk, useApiMutation, useLedgerTransaction, useOrder } from '@/lib/api/hooks'
import type { Order, SubmitResponse } from '@/lib/api/types'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useEnumLabel } from '@/i18n/enum'
import { orders as ordersMessages } from '@/i18n/messages/orders'
import { dateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AppHeader } from '@/components/app-header'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { StatusBadge } from '@/components/status-badge'
import { EligibilityPanel } from './components/eligibility-panel'
import { OrderLegsCard } from './components/order-legs'
import { AWAITING_BUSINESS_HOURS, SettlementProgress } from './components/settlement-timing'
import { awaitingApproval, legsSummary, orderTypeMeta, ref, route } from './meta'

const routeApi = getRouteApi('/_authenticated/orders/$orderId')

const happyPath = ['DRAFT', 'ELIGIBLE', 'APPROVED', 'QUEUED', 'PROCESSING', 'COMPLETED'] as const
const failed = ['INELIGIBLE', 'REJECTED', 'RETURNED', 'CANCELED', 'FAILED']

/** Horizontal lifecycle: reached steps are filled, a terminal failure replaces the rest. */
function Lifecycle({ order }: { order: Order }) {
  const label = useEnumLabel()
  const steps = happyPath.filter((s) => s !== 'APPROVED' || order.approvalRequired)
  const reached = new Set<string>(['DRAFT', ...(order.statusHistory ?? []).map((h) => h.to)])
  if (order.approvedBy) reached.add('APPROVED')
  const failure = failed.includes(order.status) ? order.status : null
  const lastReachedIndex = Math.max(...steps.map((s, i) => (reached.has(s) ? i : -1)))
  return (
    <ol className='flex flex-wrap items-center gap-y-3'>
      {steps.map((s, i) => {
        const done = i <= lastReachedIndex
        const current = !failure && s === (order.status === 'ELIGIBLE' && order.approvedBy ? 'APPROVED' : order.status)
        const showFailureHere = failure && i === lastReachedIndex + 1
        return (
          <li key={s} className='flex items-center'>
            {i > 0 && (
              <span className={cn('mx-2 h-px w-6 sm:w-10', done ? 'bg-primary' : 'bg-border')} />
            )}
            {showFailureHere ? (
              <StatusBadge value={failure} />
            ) : (
              <span
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  done ? 'bg-primary/10 text-primary' : 'text-muted-foreground',
                  current && 'ring-2 ring-primary/40',
                  failure && i > lastReachedIndex && 'opacity-40'
                )}
              >
                {done ? <Check className='size-3.5' /> : <CircleDot className='size-3.5' />}
                {label(s)}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className='flex justify-between gap-4 py-1.5 text-sm'>
      <span className='text-muted-foreground'>{label}</span>
      <span className='text-end font-medium'>{children ?? '—'}</span>
    </div>
  )
}

export function OrderDetail() {
  const { orderId } = routeApi.useParams()
  const id = Number(orderId)
  const { effectiveName: operator, isHO } = useCurrentUser()
  const { data: order, isLoading, error } = useOrder(id)
  const { data: ledger } = useLedgerTransaction(
    order?.transactionId ? (order.orderRef ?? undefined) : undefined,
    order?.transactionStatus ?? undefined
  )
  const [cancelOpen, setCancelOpen] = useState(false)
  const [submitResult, setSubmitResult] = useState<SubmitResponse | null>(null)
  const t = useMessages(ordersMessages).detail
  const c = useMessages(common)
  const label = useEnumLabel()

  const invalidate = [qk.order(id), ['orders', 'list'], qk.statistics]
  const check = useApiMutation(() => orders.eligibility(id), {
    invalidate,
    success: (r) => (r.decision === 'ELIGIBLE' ? t.toasts.eligible : undefined),
  })
  const approve = useApiMutation(() => orders.approve(id, operator), {
    invalidate,
    success: t.toasts.approvedBy(operator),
  })
  const submit = useApiMutation(() => orders.submit(id), {
    invalidate,
    onSuccess: (r) => setSubmitResult(r),
    success: (r) => (r.accepted ? (r.replayed ? t.toasts.alreadyQueued : t.toasts.queued) : undefined),
  })
  const cancel = useApiMutation(() => orders.cancel(id, operator), {
    invalidate,
    success: t.toasts.canceled,
    onSuccess: () => setCancelOpen(false),
  })

  if (isLoading)
    return (
      <>
        <AppHeader />
        <Main className='space-y-4'>
          <Skeleton className='h-10 w-64' />
          <Skeleton className='h-40 w-full' />
        </Main>
      </>
    )
  if (error || !order)
    return (
      <>
        <AppHeader />
        <Main>
          <Alert variant='destructive'>
            <AlertTitle>{t.notFound(orderId)}</AlertTitle>
            <AlertDescription>
              <Link to='/orders' className='underline'>
                {t.backToOrders}
              </Link>
            </AlertDescription>
          </Alert>
        </Main>
      </>
    )

  const meta = orderTypeMeta[order.orderType]
  const editable = ['DRAFT', 'ELIGIBLE', 'INELIGIBLE'].includes(order.status)
  const needsApproval = awaitingApproval(order)
  // Four eyes: neither the creator nor whoever impersonated the creator may approve.
  const ownOrder = operator === order.createdBy || (!!order.impersonatedBy && operator === order.impersonatedBy)
  const canApprove = isHO && !ownOrder
  const approveBlocked = !isHO ? t.approveNeedsHo : ownOrder ? t.approveFourEyes(operator) : t.approveTooltip(order.createdBy ?? '—')
  const canSubmit = order.status === 'ELIGIBLE' && (!order.approvalRequired || !!order.approvedBy)
  const busy = check.isPending || approve.isPending || submit.isPending || cancel.isPending
  const amount = legsSummary(order)
  const history = [...(order.statusHistory ?? [])].reverse()
  const audit = [...(order.audit ?? [])].reverse()

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <Button variant='ghost' size='sm' className='-ms-2' asChild>
          <Link to='/orders'>
            <ArrowLeft /> {c.nav.orders}
          </Link>
        </Button>

        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex items-start gap-4'>
            <span className='flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary'>
              <meta.icon className='size-6' />
            </span>
            <div className='space-y-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='text-2xl font-bold tracking-tight'>{ref(order)}</h1>
                <StatusBadge value={order.status} />
                {order.transactionStatus && <StatusBadge value={order.transactionStatus} label={t.ledgerStatus(label(order.transactionStatus))} />}
              </div>
              <p className='text-muted-foreground'>
                {label(order.orderType)} · <span className='font-semibold text-foreground tabular-nums'>{amount}</span> ·{' '}
                <span className='font-mono text-xs'>{route(order)}</span>
              </p>
            </div>
          </div>
          <div className='flex flex-wrap gap-2'>
            {editable && (
              <Button variant='outline' disabled={busy} onClick={() => check.mutate(undefined)}>
                {check.isPending ? <Loader2 className='animate-spin' /> : <ShieldCheck />} {t.checkEligibility}
              </Button>
            )}
            {needsApproval && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className={cn('inline-flex', !canApprove && 'cursor-not-allowed')}>
                    <Button variant='outline' disabled={busy || !canApprove} onClick={() => approve.mutate(undefined)}>
                      {approve.isPending ? <Loader2 className='animate-spin' /> : <UserCheck />} {t.approveAs(operator)}
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent className='max-w-xs'>{approveBlocked}</TooltipContent>
              </Tooltip>
            )}
            {editable && (
              <Button disabled={busy || !canSubmit} onClick={() => submit.mutate(undefined)}>
                {submit.isPending ? <Loader2 className='animate-spin' /> : <Send />} {t.submit}
              </Button>
            )}
            {editable && (
              <Button variant='ghost' className='text-destructive' disabled={busy} onClick={() => setCancelOpen(true)}>
                <Ban /> {t.cancel}
              </Button>
            )}
          </div>
        </div>

        <Card>
          <CardContent className='overflow-x-auto'>
            <Lifecycle order={order} />
          </CardContent>
        </Card>

        {submitResult && !submitResult.accepted && (
          <Alert variant='destructive'>
            <AlertTitle>{t.submitRefused}</AlertTitle>
            <AlertDescription>{submitResult.message}</AlertDescription>
          </Alert>
        )}
        <SettlementProgress order={order} />
        {order.reason && order.reasonCode !== AWAITING_BUSINESS_HOURS && (
          <Alert variant={['RETURNED', 'REJECTED', 'FAILED'].includes(order.status) ? 'destructive' : 'default'}>
            <AlertTitle className='flex items-center gap-2'>
              {order.reasonCode && <Badge variant='outline' className='font-mono'>{order.reasonCode}</Badge>}
              {label(order.status)}
            </AlertTitle>
            <AlertDescription>{order.reason}</AlertDescription>
          </Alert>
        )}

        <div className='grid gap-4 lg:grid-cols-3'>
          <div className='space-y-4 lg:col-span-2'>
            <OrderLegsCard order={order} />
            <Card>
              <CardHeader>
                <CardTitle>{t.eligibility}</CardTitle>
                <CardDescription>{t.eligibilityDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                {order.lastEligibility ? (
                  <EligibilityPanel result={order.lastEligibility} order={order} />
                ) : (
                  <p className='text-sm text-muted-foreground'>{t.notChecked}</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t.statusHistory}</CardTitle>
                <CardDescription>{t.statusHistoryDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className='relative space-y-4 border-s ps-6'>
                  {history.map((h, i) => (
                    <li key={i} className='relative'>
                      <span className='absolute top-1 -start-[29px] size-2.5 rounded-full bg-primary ring-4 ring-background' />
                      <div className='flex flex-wrap items-center gap-2'>
                        {h.from && <StatusBadge value={h.from} dot={false} />}
                        {h.from && <span className='text-muted-foreground'>→</span>}
                        <StatusBadge value={h.to} />
                        <Badge variant='outline' className='text-[10px]'>{h.source}</Badge>
                        <span className='ms-auto text-xs text-muted-foreground'>{dateTime(h.at)}</span>
                      </div>
                      {h.note && <p className='mt-1 text-sm text-muted-foreground'>{h.note}</p>}
                    </li>
                  ))}
                  {history.length === 0 && <li className='text-sm text-muted-foreground'>{t.createdAsDraft}</li>}
                </ol>
              </CardContent>
            </Card>
          </div>

          <div className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>{t.details}</CardTitle>
              </CardHeader>
              <CardContent className='divide-y'>
                <Field label={t.fields.type}>{label(order.orderType)}</Field>
                <Field label={t.fields.category}>{label(order.category)}</Field>
                {order.fromAccountId && (
                  <Field label={t.fields.from}>
                    <Link className='text-primary hover:underline' to='/accounts/$accountId' params={{ accountId: String(order.fromAccountId) }}>
                      {t.account(order.fromAccountId)}
                    </Link>
                  </Field>
                )}
                {order.toAccountId && (
                  <Field label={t.fields.to}>
                    <Link className='text-primary hover:underline' to='/accounts/$accountId' params={{ accountId: String(order.toAccountId) }}>
                      {t.account(order.toAccountId)}
                    </Link>
                  </Field>
                )}
                {order.bankLast4 && <Field label={t.fields.bankAccount}>••{order.bankLast4}</Field>}
                {order.iraTaxYear && <Field label={t.fields.iraTaxYear}>{order.iraTaxYear}</Field>}
                <Field label={t.fields.amount}>{amount}</Field>
                <Field label={t.fields.createdBy}>
                  {order.createdBy && order.impersonatedBy
                    ? t.createdByImpersonated(order.createdBy, order.impersonatedBy)
                    : order.createdBy}
                </Field>
                <Field label={t.fields.created}>{dateTime(order.createdAt)}</Field>
                <Field label={t.fields.approval}>
                  {order.approvalRequired
                    ? order.approvedBy
                      ? `${order.approvedBy} · ${dateTime(order.approvedAt)}`
                      : t.approvalPending
                    : t.approvalNotRequired}
                </Field>
                <Field label={t.fields.submitted}>{dateTime(order.submittedAt)}</Field>
                {order.expectedSettlementAt && !order.completedAt && (
                  <Field label={t.fields.expectedSettlement}>{dateTime(order.expectedSettlementAt)}</Field>
                )}
                <Field label={t.fields.completed}>{dateTime(order.completedAt)}</Field>
                <Field label={t.fields.nextStatuses}>
                  {order.allowedNextStatuses.length ? order.allowedNextStatuses.map((s) => label(s)).join(', ') : '—'}
                </Field>
              </CardContent>
            </Card>

            {ledger && (
              <Card>
                <CardHeader>
                  <CardTitle>{t.ledgerTransaction}</CardTitle>
                  <CardDescription>EsPortfolio #{ledger.id}</CardDescription>
                </CardHeader>
                <CardContent className='divide-y'>
                  <Field label={t.fields.status}><StatusBadge value={ledger.status} /></Field>
                  <Field label={t.fields.expectedSettlement}>{dateTime(ledger.expectedSettlementAt)}</Field>
                  <Field label={t.fields.settled}>{dateTime(ledger.settledAt)}</Field>
                  {ledger.reasonCode && <Field label={t.fields.returnCode}>{ledger.reasonCode}</Field>}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>{t.audit}</CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                {audit.map((a, i) => (
                  <div key={i} className='text-sm'>
                    <div className='flex justify-between gap-2'>
                      <span className='font-mono text-xs font-semibold'>{a.action}</span>
                      <span className='text-xs text-muted-foreground'>{dateTime(a.occurredAt)}</span>
                    </div>
                    <p className='text-muted-foreground'>{a.description}</p>
                    {i < audit.length - 1 && <Separator className='mt-3' />}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </Main>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t.cancelDialog.title(ref(order))}
        desc={t.cancelDialog.desc(operator)}
        confirmText={t.cancelDialog.confirm}
        cancelBtnText={t.cancelDialog.keep}
        destructive
        isLoading={cancel.isPending}
        handleConfirm={() => cancel.mutate(undefined)}
      />
    </>
  )
}
