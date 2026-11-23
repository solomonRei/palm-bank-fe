import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileClock,
  FileText,
  FileWarning,
  FileX2,
  ListChecks,
  ShieldAlert,
  Undo2,
  XCircle,
} from 'lucide-react'
import { orders as ordersApi } from '@/lib/api/client'
import { qk, useApiMutation } from '@/lib/api/hooks'
import type { DocumentRequirement, Eligibility, Order } from '@/lib/api/types'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useEnumLabel } from '@/i18n/enum'
import { orders } from '@/i18n/messages/orders'
import { dateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { RoleGate } from '@/components/role-gate'
import { StatusBadge } from '@/components/status-badge'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'

/** Reason / warning codes of the document rules: shown with their translated label. */
const DOCUMENT_CODES = new Set(['DOCUMENT_REQUIRED', 'DOCUMENT_OVERRIDDEN'])

const docIcon = { MISSING: FileX2, PENDING_ADA: FileClock, OVERRIDDEN: FileCheck2 } as const

/**
 * One required document with what stands in for it. On an order page an HO can waive a missing or
 * pending document for this order (override) or take the waiver back.
 */
function DocumentRow({ doc, order }: { doc: DocumentRequirement; order?: Order }) {
  const t = useMessages(orders).eligibility
  const c = useMessages(common)
  const label = useEnumLabel()
  const qc = useQueryClient()
  const { isHO, effectiveName } = useCurrentUser()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const Icon = docIcon[doc.status] ?? FileText
  const accountId = order?.fromAccountId ?? order?.toAccountId
  const grant = order?.documentOverrides?.find((o) => o.id === doc.overrideId)

  const onOrder = (r: Order) => qc.setQueryData(qk.order(r.id), r)
  const invalidate = [['orders', 'list'], qk.statistics]
  const add = useApiMutation(
    () => ordersApi.addDocumentOverride(order!.id, { conditionCode: doc.code, reason: reason.trim(), grantedBy: effectiveName }),
    {
      invalidate,
      success: t.overrideAdded,
      onSuccess: (r) => {
        onOrder(r)
        setOpen(false)
        setReason('')
      },
    }
  )
  const remove = useApiMutation(() => ordersApi.removeDocumentOverride(order!.id, doc.overrideId!), {
    invalidate,
    success: t.overrideRemoved,
    onSuccess: onOrder,
  })
  const editable = !!order && ['DRAFT', 'ELIGIBLE', 'INELIGIBLE'].includes(order.status)

  return (
    <li className='flex flex-wrap items-start gap-2 rounded-md bg-background/60 px-2 py-2 text-sm'>
      <Icon
        className={cn(
          'mt-0.5 size-4 shrink-0',
          doc.status === 'MISSING' && 'text-red-600',
          doc.status === 'PENDING_ADA' && 'text-amber-600',
          doc.status === 'OVERRIDDEN' && 'text-violet-600'
        )}
      />
      <div className='min-w-0 flex-1 space-y-0.5'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='font-medium'>{label(doc.code)}</span>
          <StatusBadge value={doc.status} />
        </div>
        <p className='text-muted-foreground'>{doc.message}</p>
        {doc.status === 'PENDING_ADA' && doc.pendingAuthorizationId != null && (
          <p className='text-xs text-amber-700 dark:text-amber-400'>
            {t.pendingReview(doc.pendingAuthorizationId)}
            {accountId && (
              <>
                {' · '}
                <Link
                  to='/accounts/$accountId'
                  params={{ accountId: String(accountId) }}
                  search={{ tab: 'documents' }}
                  className='font-medium underline-offset-4 hover:underline'
                >
                  {t.openDocuments}
                </Link>
              </>
            )}
          </p>
        )}
        {doc.status === 'OVERRIDDEN' && (
          <p className='text-xs text-muted-foreground'>
            {t.overriddenBy(doc.overriddenBy ?? grant?.grantedBy ?? '—')}
            {grant?.impersonatedBy && ` (${t.impersonatedBy(grant.impersonatedBy)})`}
            {grant?.grantedAt && ` · ${dateTime(grant.grantedAt)}`}
            {(doc.overrideReason ?? grant?.reason) && (
              <span className='block italic'>“{doc.overrideReason ?? grant?.reason}”</span>
            )}
          </p>
        )}
      </div>
      {editable && (doc.status === 'MISSING' || doc.status === 'PENDING_ADA') && (
        <RoleGate allowed={isHO} reason={c.gate.hoOnly}>
          <Button size='sm' variant='outline' disabled={!isHO} onClick={() => setOpen(true)}>
            <FileCheck2 /> {t.override}
          </Button>
        </RoleGate>
      )}
      {editable && doc.status === 'OVERRIDDEN' && doc.overrideId != null && (
        <RoleGate allowed={isHO} reason={c.gate.hoOnly}>
          <Button size='sm' variant='ghost' disabled={!isHO || remove.isPending} onClick={() => remove.mutate(undefined)}>
            <Undo2 /> {t.removeOverride}
          </Button>
        </RoleGate>
      )}
      {order && (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title={t.overrideDialog.title(label(doc.code))}
          desc={t.overrideDialog.desc}
          confirmText={t.overrideDialog.confirm}
          disabled={!reason.trim()}
          isLoading={add.isPending}
          handleConfirm={() => add.mutate(undefined)}
        >
          <div className='grid gap-2'>
            <Label htmlFor={`override-${doc.code}`}>{t.overrideDialog.reason}</Label>
            <Textarea
              id={`override-${doc.code}`}
              value={reason}
              placeholder={t.overrideDialog.reasonPlaceholder}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </ConfirmDialog>
      )}
    </li>
  )
}

/**
 * Result of the rule chain: decision, blocking reasons, conditions, warnings, required documents
 * and the rules that ran. With `order`, document requirements get override actions.
 */
export function EligibilityPanel({
  result,
  compact,
  order,
}: {
  result: Eligibility
  compact?: boolean
  order?: Order
}) {
  const t = useMessages(orders).eligibility
  const label = useEnumLabel()
  const ok = result.decision === 'ELIGIBLE'
  const warnings = result.warnings.map((w) => (typeof w === 'string' ? { code: w, message: w } : w))
  const documents = result.documents ?? []
  return (
    <div
      className={cn(
        'space-y-3 rounded-lg border p-4',
        ok ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'
      )}
    >
      <div className='flex flex-wrap items-center gap-2'>
        {ok ? (
          <CheckCircle2 className='size-5 text-emerald-600' />
        ) : (
          <XCircle className='size-5 text-red-600' />
        )}
        <span className='font-semibold'>{ok ? t.eligible : t.notEligible}</span>
        {result.category && <Badge variant='outline'>{label(result.category)}</Badge>}
        {result.strategy && <Badge variant='outline'>{result.strategy}</Badge>}
        {result.approvalRequired && (
          <Badge className='bg-amber-500/15 text-amber-700 dark:text-amber-400'>{t.approvalRequired}</Badge>
        )}
        <span className='ms-auto text-xs text-muted-foreground'>
          {result.rulesVersion} · {dateTime(result.checkedAt)}
        </span>
      </div>

      {result.reasons.length > 0 && (
        <ul className='space-y-1.5'>
          {result.reasons.map((r) => (
            <li key={r.code + r.message} className='flex gap-2 text-sm'>
              <ShieldAlert className='mt-0.5 size-4 shrink-0 text-red-600' />
              <span>
                <span className='font-mono text-xs font-semibold'>{r.code}</span>
                {DOCUMENT_CODES.has(r.code) && <Badge variant='outline' className='ms-1.5'>{label(r.code)}</Badge>} {r.message}
                {r.rule && <span className='text-xs text-muted-foreground'> · {r.rule}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {result.conditions.length > 0 && (
        <ul className='space-y-1.5'>
          {result.conditions.map((c) => (
            <li key={c.code + c.message} className='flex gap-2 text-sm'>
              <ListChecks className='mt-0.5 size-4 shrink-0 text-sky-600' />
              <span>
                <span className='font-mono text-xs font-semibold'>{c.code}</span> {c.message}
                <span className='text-xs text-muted-foreground'> · {label(c.kind)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {warnings.length > 0 && (
        <ul className='space-y-1.5'>
          {warnings.map((w) => (
            <li key={w.code + w.message} className='flex gap-2 text-sm'>
              <AlertTriangle className='mt-0.5 size-4 shrink-0 text-amber-600' />
              <span>
                {DOCUMENT_CODES.has(w.code) && <Badge variant='outline' className='me-1.5'>{label(w.code)}</Badge>}
                {w.message}
              </span>
            </li>
          ))}
        </ul>
      )}
      {documents.length > 0 && (
        <div className='space-y-1.5'>
          <div className='flex items-center gap-2 text-sm font-medium'>
            <FileText className='size-4 text-muted-foreground' /> {t.documents}
          </div>
          <ul className='space-y-1.5'>
            {documents.map((d) => (
              <DocumentRow key={d.code} doc={d} order={order} />
            ))}
          </ul>
        </div>
      )}
      {documents.length === 0 && result.missingDocuments.length > 0 && (
        <div className='flex flex-wrap items-center gap-2 text-sm'>
          <FileWarning className='size-4 text-amber-600' /> {t.missingDocuments}
          {result.missingDocuments.map((d) => (
            <Badge key={d} variant='outline'>
              {d}
            </Badge>
          ))}
        </div>
      )}
      {result.authorization && (
        <p className='text-sm text-muted-foreground'>
          {t.usesAuthorization(result.authorization.id, result.authorization.type)}
        </p>
      )}

      {!compact && result.checkedRules.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger className='text-xs text-muted-foreground underline-offset-4 hover:underline'>
            {t.rulesChecked(result.checkedRules.length)}
            {result.stoppedAtRule && t.stoppedAt(result.stoppedAtRule)}
          </CollapsibleTrigger>
          <CollapsibleContent className='mt-2 flex flex-wrap gap-1'>
            {result.checkedRules.map((r) => (
              <Badge
                key={r}
                variant='outline'
                className={cn(
                  'font-mono text-[10px]',
                  r === result.stoppedAtRule && 'border-red-500 text-red-600'
                )}
              >
                {r}
              </Badge>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
