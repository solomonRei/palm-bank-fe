import { useMemo, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { AlertTriangle, Ban, Check, ChevronDown, FileWarning, Loader2, Search, ShieldCheck, Users } from 'lucide-react'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { newOrder } from '@/i18n/messages/new-order'
import { errorMessage, orders } from '@/lib/api/client'
import { useAccounts, useValuation } from '@/lib/api/hooks'
import type { Account, Eligibility } from '@/lib/api/types'
import { money, num } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge } from '@/components/status-badge'
import { EligibilityPanel } from '../components/eligibility-panel'
import { BusinessWindowNote } from '../components/settlement-timing'
import { type Availability, type Chosen, type Group, GROUPS, type Line, classify, owners, reviewState, sameOwner } from './lib'

// ------------------------------------------------------------------ shared

function AccountCard({
  account,
  selected,
  disabled,
  onSelect,
  children,
}: {
  account: Account
  selected?: boolean
  disabled?: boolean
  onSelect?: () => void
  children?: React.ReactNode
}) {
  const label = useEnumLabel()
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex w-full flex-col gap-2 rounded-xl border p-4 text-start transition-colors',
        'hover:border-primary/50 hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent',
        selected && 'border-primary bg-primary/5 ring-2 ring-primary/30'
      )}
    >
      <div className='flex items-start justify-between gap-2'>
        <div className='min-w-0'>
          <div className='flex items-center gap-2'>
            <span className='font-semibold tabular-nums'>#{account.id}</span>
            <span className='truncate font-medium'>{owners(account)}</span>
          </div>
          <p className='text-xs text-muted-foreground'>
            <span className='font-mono'>{account.accountNum}</span> · {label(account.accountType)} ·{' '}
            {label(account.registrationType)}
          </p>
        </div>
        {selected ? (
          <span className='flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground'>
            <Check className='size-4' />
          </span>
        ) : (
          account.status !== 'ACTIVE' && <StatusBadge value={account.status} />
        )}
      </div>
      {children}
    </button>
  )
}

// ------------------------------------------------------------------ 1. source

/** Client-side reasons an account cannot send a journal at all. */
function useSendBlockers() {
  const t = useMessages(newOrder).source
  const label = useEnumLabel()
  return (a: Account) => {
    const out: string[] = []
    if (a.status !== 'ACTIVE') out.push(t.notActive(label(a.status)))
    if (a.configuration?.transfersSuspended) out.push(t.suspended)
    if (a.configuration && !a.configuration.journalsOutEnabled) out.push(t.journalsOut)
    a.restrictions.forEach((r) => out.push(t.restriction(label(r.code))))
    return out
  }
}

export function SourceStep({ value, onChange }: { value?: number; onChange: (id: number) => void }) {
  const t = useMessages(newOrder).source
  const label = useEnumLabel()
  const { data: accounts = [], isLoading } = useAccounts()
  const blockers = useSendBlockers()
  const [q, setQ] = useState('')
  const shown = accounts.filter((a) => {
    const text = `#${a.id} ${a.accountNum} ${owners(a)} ${label(a.accountType)} ${label(a.registrationType)}`
    return text.toLowerCase().includes(q.trim().toLowerCase())
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
        <CardDescription>{t.description}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='relative max-w-sm'>
          <Search className='absolute start-2.5 top-2.5 size-4 text-muted-foreground' />
          <Input className='ps-8' placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {isLoading ? (
          <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className='h-24 rounded-xl' />
            ))}
          </div>
        ) : !shown.length ? (
          <p className='text-sm text-muted-foreground'>{t.empty}</p>
        ) : (
          <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {shown.map((a) => {
              const why = blockers(a)
              const hard = a.status !== 'ACTIVE' || a.configuration?.transfersSuspended || !a.configuration?.journalsOutEnabled
              return (
                <AccountCard key={a.id} account={a} selected={a.id === value} disabled={!!hard} onSelect={() => onChange(a.id)}>
                  {why.length > 0 && (
                    <div className='flex flex-wrap gap-1'>
                      {why.map((w) => (
                        <Badge key={w} variant='outline' className={cn(hard ? 'border-destructive/40 text-destructive' : 'border-amber-500/40 text-amber-700 dark:text-amber-400')}>
                          {hard ? <Ban /> : <AlertTriangle />} {w}
                        </Badge>
                      ))}
                    </div>
                  )}
                </AccountCard>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Small holdings summary of the selected source account. */
export function SourceSummary({ accountId }: { accountId: number }) {
  const t = useMessages(newOrder).source
  const { data, isLoading } = useValuation(accountId, 'LAST')
  if (isLoading) return <Skeleton className='h-5 w-48' />
  const positions = (data?.positions ?? []).filter((p) => p.quantity > 0)
  const cash = positions.filter((p) => p.assetType === 'CASH').reduce((s, p) => s + p.marketValue, 0)
  const securities = positions.filter((p) => p.assetType === 'SECURITY').length
  return (
    <span className='text-sm text-muted-foreground'>
      {t.cash}: <span className='font-medium text-foreground tabular-nums'>{money(cash)}</span> · {t.positions(securities)}
    </span>
  )
}

// ------------------------------------------------------------------ 2. destination

const groupStyle: Record<Group, { icon: typeof Check; className: string }> = {
  available: { icon: Check, className: 'text-emerald-600 dark:text-emerald-400' },
  conditional: { icon: ShieldCheck, className: 'text-sky-600 dark:text-sky-400' },
  documents: { icon: FileWarning, className: 'text-amber-600 dark:text-amber-400' },
  blocked: { icon: Ban, className: 'text-destructive' },
}

export function DestinationStep({
  from,
  value,
  onChange,
}: {
  from: Account
  value?: number
  onChange: (id: number) => void
}) {
  const t = useMessages(newOrder).destination
  const label = useEnumLabel()
  const { data: accounts = [] } = useAccounts()
  const candidates = accounts.filter((a) => a.id !== from.id)
  const probes = useQueries({
    queries: candidates.map((a) => ({
      queryKey: ['new-order', 'probe', from.id, a.id],
      queryFn: () => orders.checkJournal({ fromAccountId: from.id, toAccountId: a.id, assetCode: 'USD', quantity: 1 }),
      staleTime: 30_000,
      retry: false,
    })),
  })
  const loading = probes.some((p) => p.isLoading)
  const rows = candidates.map((a, i) => {
    const p = probes[i]
    const availability: Availability | undefined = p.data
      ? classify(p.data)
      : p.error
        ? { group: 'blocked', reasons: [{ code: 'ERROR', message: errorMessage(p.error) }], approval: false, conditions: [] }
        : undefined
    return { account: a, availability }
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
        <CardDescription>{t.description(`#${from.id} ${owners(from)}`)}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        {loading && (
          <p className='flex items-center gap-2 text-sm text-muted-foreground'>
            <Loader2 className='size-4 animate-spin' /> {t.checking}
          </p>
        )}
        {GROUPS.map((g) => {
          const inGroup = rows.filter((r) => r.availability?.group === g)
          const Icon = groupStyle[g].icon
          if (loading && !inGroup.length) return null
          return (
            <section key={g} className='space-y-3'>
              <h3 className={cn('flex items-center gap-2 text-sm font-semibold', groupStyle[g].className)}>
                <Icon className='size-4' /> {t[g]} <Badge variant='secondary'>{inGroup.length}</Badge>
              </h3>
              {!inGroup.length ? (
                <p className='text-sm text-muted-foreground'>{t.none}</p>
              ) : (
                <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
                  {inGroup.map(({ account, availability }) => (
                    <AccountCard
                      key={account.id}
                      account={account}
                      selected={account.id === value}
                      disabled={g === 'blocked'}
                      onSelect={() => onChange(account.id)}
                    >
                      <div className='flex flex-wrap gap-1'>
                        <Badge variant='outline'>
                          <Users /> {sameOwner(from, account) ? t.sameOwner : t.thirdParty}
                        </Badge>
                        {availability?.approval && <Badge variant='outline'>{t.approval}</Badge>}
                        {availability?.conditions.map((c) => (
                          <Badge key={c} variant='outline'>
                            {label(c)}
                          </Badge>
                        ))}
                      </div>
                      {availability?.reasons.map((r) => (
                        <p key={r.code + r.message} className={cn('text-xs', groupStyle[g].className)}>
                          <span className='font-medium'>{label(r.code)}</span> — {r.message}
                        </p>
                      ))}
                    </AccountCard>
                  ))}
                </div>
              )}
            </section>
          )
        })}
        <p className='text-xs text-muted-foreground'>{t.scopeNote}</p>
      </CardContent>
    </Card>
  )
}

// ------------------------------------------------------------------ 3. assets

export function AssetsStep({
  from,
  to,
  lines,
  loading,
  qty,
  onQty,
  picked,
  onPick,
}: {
  from: Account
  to: Account
  lines: Line[]
  loading: boolean
  qty: Record<string, string>
  onQty: (code: string, v: string) => void
  picked: Record<string, boolean>
  onPick: (code: string, v: boolean) => void
}) {
  const t = useMessages(newOrder).assets
  const label = useEnumLabel()
  const securitiesOff = from.configuration && !from.configuration.securitiesTransferOutEnabled
  const chosen = lines.filter((l) => picked[l.assetCode] && Number(qty[l.assetCode]) > 0)
  const total = chosen.reduce((s, l) => s + Number(qty[l.assetCode]) * l.price, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
        <CardDescription>{t.description(`#${from.id} ${owners(from)}`, `#${to.id} ${owners(to)}`)}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        {securitiesOff && (
          <Alert>
            <AlertTriangle />
            <AlertDescription>{t.securitiesOutDisabled}</AlertDescription>
          </Alert>
        )}
        {loading ? (
          <Skeleton className='h-40' />
        ) : !lines.length ? (
          <p className='text-sm text-muted-foreground'>{t.empty}</p>
        ) : (
          <div className='overflow-x-auto rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-10' />
                  <TableHead>{t.asset}</TableHead>
                  <TableHead className='hidden text-end xl:table-cell'>{t.held}</TableHead>
                  <TableHead className='text-end'>{t.available}</TableHead>
                  <TableHead className='text-end'>{t.price}</TableHead>
                  <TableHead className='min-w-40'>{t.quantity}</TableHead>
                  <TableHead className='text-end'>{t.value}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((l) => {
                  const disabled = (l.assetType === 'SECURITY' && !!securitiesOff) || l.available <= 0
                  const v = qty[l.assetCode] ?? ''
                  const n = Number(v)
                  const tooMuch = n > l.available
                  const isCash = l.assetType === 'CASH'
                  return (
                    <TableRow key={l.assetCode} data-state={picked[l.assetCode] ? 'selected' : undefined} className={cn(disabled && 'opacity-50')}>
                      <TableCell>
                        <Checkbox
                          disabled={disabled}
                          checked={!!picked[l.assetCode]}
                          onCheckedChange={(c) => onPick(l.assetCode, c === true)}
                          aria-label={l.assetCode}
                        />
                      </TableCell>
                      <TableCell>
                        <span className='font-medium'>{l.assetCode}</span>{' '}
                        <span className='text-xs text-muted-foreground'>{label(l.assetType).toLowerCase()}</span>
                      </TableCell>
                      <TableCell className='hidden text-end tabular-nums xl:table-cell'>{isCash ? money(l.held, l.currency) : num(l.held)}</TableCell>
                      <TableCell className='text-end tabular-nums'>
                        {isCash ? money(l.available, l.currency) : num(l.available)}
                        {isCash && <div className='text-xs text-muted-foreground'>{t.withdrawable}</div>}
                      </TableCell>
                      <TableCell className='text-end tabular-nums'>{isCash ? '—' : money(l.price, l.currency)}</TableCell>
                      <TableCell>
                        <div className='flex items-center gap-1'>
                          <Input
                            type='number'
                            inputMode='decimal'
                            min={0}
                            step={isCash ? '0.01' : '1'}
                            disabled={disabled}
                            value={v}
                            aria-invalid={tooMuch}
                            className='h-8 w-24 shrink-0 tabular-nums'
                            onChange={(e) => {
                              onQty(l.assetCode, e.target.value)
                              onPick(l.assetCode, Number(e.target.value) > 0)
                            }}
                          />
                          <Button
                            type='button'
                            variant='ghost'
                            size='sm'
                            disabled={disabled}
                            onClick={() => {
                              onQty(l.assetCode, String(l.available))
                              onPick(l.assetCode, true)
                            }}
                          >
                            {t.max}
                          </Button>
                        </div>
                        {tooMuch && <p className='mt-1 text-xs text-destructive'>{t.tooMuch}</p>}
                      </TableCell>
                      <TableCell className='text-end font-medium tabular-nums'>
                        {n > 0 ? money(n * l.price, l.currency) : '—'}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
        {chosen.length > 0 && (
          <p className='text-end text-sm font-medium'>{t.selection(chosen.length, money(total))}</p>
        )}
      </CardContent>
    </Card>
  )
}

// ------------------------------------------------------------------ 4. review

export function ReviewStep({
  from,
  to,
  chosen,
  checks,
}: {
  from: Account
  to: Account
  chosen: Chosen[]
  checks: { data?: Eligibility; isFetching: boolean; error: unknown; refetch: () => unknown }[]
}) {
  const t = useMessages(newOrder).review
  const label = useEnumLabel()
  const fetching = checks.some((c) => c.isFetching)
  const state = reviewState(checks)
  const total = useMemo(() => chosen.reduce((s, c) => s + c.quantity * c.line.price, 0), [chosen])
  return (
    <Card>
      <CardHeader className='flex flex-row items-start justify-between gap-4'>
        <div className='space-y-1.5'>
          <CardTitle>{t.title}</CardTitle>
          <CardDescription>{t.description}</CardDescription>
        </div>
        <Button variant='outline' size='sm' disabled={fetching} onClick={() => checks.forEach((c) => c.refetch())}>
          {fetching ? <Loader2 className='animate-spin' /> : <ShieldCheck />} {fetching ? t.checking : t.recheck}
        </Button>
      </CardHeader>
      <CardContent className='space-y-4'>
        <BusinessWindowNote />
        <div className='flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm'>
          <span className='text-muted-foreground'>{t.route}:</span>
          <span className='font-medium'>
            #{from.id} {owners(from)}
          </span>
          →
          <span className='font-medium'>
            #{to.id} {owners(to)}
          </span>
          <span className='ms-auto font-semibold tabular-nums'>{money(total)}</span>
        </div>
        <div className='space-y-2'>
          {chosen.map((c, i) => {
            const res = checks[i]
            const e = res?.data
            const ok = e?.decision === 'ELIGIBLE'
            const first = e?.reasons[0] ?? e?.conditions[0]
            return (
              <Collapsible key={c.line.assetCode} className='rounded-lg border'>
                <div className='flex flex-wrap items-center gap-3 p-3'>
                  <span className='w-20 font-semibold'>{c.line.assetCode}</span>
                  <span className='tabular-nums'>
                    {c.line.assetType === 'CASH' ? money(c.quantity, c.line.currency) : num(c.quantity)}
                  </span>
                  <span className='text-sm text-muted-foreground tabular-nums'>{money(c.quantity * c.line.price)}</span>
                  <span className='ms-auto flex items-center gap-2'>
                    {res?.isFetching ? (
                      <Loader2 className='size-4 animate-spin text-muted-foreground' />
                    ) : res?.error ? (
                      <span className='text-xs text-destructive'>{errorMessage(res.error)}</span>
                    ) : e ? (
                      <StatusBadge value={ok ? 'ELIGIBLE' : 'INELIGIBLE'} label={ok ? t.eligible : t.ineligible} />
                    ) : null}
                    {e && (
                      <CollapsibleTrigger asChild>
                        <Button variant='ghost' size='sm'>
                          {t.details} <ChevronDown />
                        </Button>
                      </CollapsibleTrigger>
                    )}
                  </span>
                  {first && !res?.isFetching && (
                    <p className={cn('basis-full text-xs', ok ? 'text-muted-foreground' : 'text-destructive')}>
                      <span className='font-medium'>{label(first.code)}</span> — {first.message}
                    </p>
                  )}
                </div>
                {e && (
                  <CollapsibleContent className='border-t p-3'>
                    <EligibilityPanel result={e} compact />
                  </CollapsibleContent>
                )}
              </Collapsible>
            )
          })}
        </div>
        {state === 'blocked' && (
          <Alert variant='destructive'>
            <Ban />
            <AlertDescription>{t.blockedNote}</AlertDescription>
          </Alert>
        )}
        {state === 'documents' && (
          <Alert>
            <AlertTriangle />
            <AlertDescription>{t.documentsNote}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
