import { useState } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { BadgeCheck, Ban, Check, FileUp, Loader2, Stamp, X } from 'lucide-react'
import { iam } from '@/lib/api/client'
import { qk, useApiMutation, useAuthorizations } from '@/lib/api/hooks'
import {
  AUTHORIZATION_TYPES,
  type Authorization,
  type AuthorizationType,
} from '@/lib/api/types'
import { date, dateTime, money, num } from '@/lib/format'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DataTable } from '@/components/data-table'
import { RoleGate } from '@/components/role-gate'
import { StatusBadge } from '@/components/status-badge'
import { type Shape, useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { enumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'

type DocMessages = Shape<typeof accounts.en>['documents']
type Review = { kind: 'approve' | 'reject' | 'revoke'; doc: Authorization }

/** Statuses a document can still be revoked from. */
const REVOCABLE = new Set(['ADA_PENDING', 'ADA_APPROVED'])

const docName = (a: Authorization) => `${enumLabel(a.type)} #${a.id}`

/** yyyy-mm-dd from a date input -> ISO instant at the start (or end) of that UTC day. */
const toInstant = (d: string, endOfDay = false) =>
  d ? new Date(`${d}T${endOfDay ? '23:59:59' : '00:00:00'}Z`).toISOString() : null

const getColumns = (
  t: DocMessages,
  opts: { isHO: boolean; hoOnly: string; onReview: (r: Review) => void }
): ColumnDef<Authorization>[] => [
  {
    accessorKey: 'type',
    header: t.document,
    cell: ({ row }) => (
      <div className='leading-tight'>
        <div className='font-medium'>
          {enumLabel(row.original.type)} <span className='text-xs text-muted-foreground'>#{row.original.id}</span>
        </div>
        <div className='text-xs text-muted-foreground'>{(t.typeHint as Record<string, string>)[row.original.type] ?? ''}</div>
      </div>
    ),
  },
  { accessorKey: 'payeeAccountId', header: t.payee, cell: ({ getValue }) => (getValue() ? `#${getValue<number>()}` : t.any) },
  {
    id: 'limit',
    header: t.limit,
    meta: { className: 'text-end tabular-nums' },
    cell: ({ row }) =>
      row.original.maxAmount == null
        ? '—'
        : row.original.assetCode === 'USD' || !row.original.assetCode
          ? money(row.original.maxAmount)
          : `${num(row.original.maxAmount)} ${row.original.assetCode}`,
  },
  {
    id: 'valid',
    header: t.valid,
    cell: ({ row }) => (
      <span className='whitespace-nowrap text-muted-foreground'>
        {date(row.original.validFrom)} – {date(row.original.validUntil)}
      </span>
    ),
  },
  {
    id: 'checks',
    header: t.signatures,
    cell: ({ row }) => (
      <span className='flex gap-1'>
        {row.original.signedByAllOwners && (
          <Badge variant='outline'>
            <BadgeCheck /> {t.allOwners}
          </Badge>
        )}
        {row.original.medallionGuaranteed && (
          <Badge variant='outline'>
            <Stamp /> {t.medallion}
          </Badge>
        )}
      </span>
    ),
  },
  {
    accessorKey: 'status',
    header: t.status,
    cell: ({ row }) => (
      <span className='flex flex-wrap items-center gap-1.5'>
        <StatusBadge value={row.original.status} />
        {row.original.consumedByTransferRef && (
          <span className='text-xs text-muted-foreground'>{t.by(row.original.consumedByTransferRef)}</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: 'uploadedBy',
    header: t.uploadedBy,
    cell: ({ row }) => (
      <div className='leading-tight'>
        <div>{row.original.uploadedBy ?? '—'}</div>
        <div className='text-xs text-muted-foreground'>{dateTime(row.original.createdAt)}</div>
      </div>
    ),
  },
  {
    id: 'review',
    header: t.review,
    cell: ({ row }) =>
      row.original.reviewedBy ? (
        <div className='max-w-56 leading-tight'>
          <div>
            {row.original.reviewedBy}
            {row.original.reviewedAt && (
              <span className='text-xs text-muted-foreground'> · {dateTime(row.original.reviewedAt)}</span>
            )}
          </div>
          {row.original.reviewNote && (
            <div className='text-xs whitespace-normal text-muted-foreground italic'>“{row.original.reviewNote}”</div>
          )}
        </div>
      ) : (
        <span className='text-muted-foreground'>—</span>
      ),
  },
  {
    id: 'actions',
    header: t.actions,
    cell: ({ row }) => {
      const doc = row.original
      const pending = doc.status === 'ADA_PENDING'
      return (
        <span className='flex justify-end gap-1'>
          {pending && (
            <RoleGate allowed={opts.isHO} reason={opts.hoOnly}>
              <Button size='sm' variant='outline' disabled={!opts.isHO} onClick={() => opts.onReview({ kind: 'approve', doc })}>
                <Check /> {t.approve}
              </Button>
            </RoleGate>
          )}
          {pending && (
            <RoleGate allowed={opts.isHO} reason={opts.hoOnly}>
              <Button
                size='sm'
                variant='outline'
                className='text-destructive'
                disabled={!opts.isHO}
                onClick={() => opts.onReview({ kind: 'reject', doc })}
              >
                <X /> {t.reject}
              </Button>
            </RoleGate>
          )}
          {REVOCABLE.has(doc.status) && (
            <Button size='sm' variant='ghost' onClick={() => opts.onReview({ kind: 'revoke', doc })}>
              <Ban /> {t.revoke}
            </Button>
          )}
        </span>
      )
    },
  },
]

function UploadDialog({
  accountId,
  open,
  onOpenChange,
}: {
  accountId: number
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const t = useMessages(accounts).documents
  const today = new Date().toISOString().slice(0, 10)
  const [type, setType] = useState<AuthorizationType>('LOA')
  const [payee, setPayee] = useState('')
  const [asset, setAsset] = useState('USD')
  const [maxAmount, setMaxAmount] = useState('')
  const [validFrom, setValidFrom] = useState(today)
  const [validUntil, setValidUntil] = useState('')
  const [allOwners, setAllOwners] = useState(true)
  const [medallion, setMedallion] = useState(false)
  const upload = useApiMutation(
    () =>
      iam.createAuthorization(accountId, {
        type,
        payeeAccountId: payee ? Number(payee) : null,
        assetCode: asset.trim() || null,
        maxAmount: maxAmount ? Number(maxAmount) : null,
        validFrom: toInstant(validFrom),
        validUntil: toInstant(validUntil, true),
        signedByAllOwners: allOwners,
        medallionGuaranteed: medallion,
      }),
    {
      invalidate: [qk.authorizations(accountId)],
      success: t.uploaded,
      onSuccess: () => onOpenChange(false),
    }
  )
  const invalidRange = !!validFrom && !!validUntil && validUntil < validFrom
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.uploadTitle}</DialogTitle>
          <DialogDescription>{t.uploadDesc}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='grid gap-2 sm:col-span-2'>
            <Label>{t.type}</Label>
            <Select value={type} onValueChange={(v) => setType(v as AuthorizationType)}>
              <SelectTrigger className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AUTHORIZATION_TYPES.map((v) => (
                  <SelectItem key={v} value={v}>
                    {enumLabel(v)}
                    <span className='text-xs text-muted-foreground'>{(t.typeHint as Record<string, string>)[v]}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='doc-payee'>{t.payeeAccount}</Label>
            <Input
              id='doc-payee'
              inputMode='numeric'
              placeholder={t.payeeHint}
              value={payee}
              onChange={(e) => setPayee(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='doc-asset'>{t.asset}</Label>
            <Input id='doc-asset' value={asset} onChange={(e) => setAsset(e.target.value.toUpperCase())} />
          </div>
          <div className='grid gap-2 sm:col-span-2'>
            <Label htmlFor='doc-max'>{t.maxAmount}</Label>
            <Input
              id='doc-max'
              type='number'
              min={0}
              step='any'
              placeholder={t.optional}
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='doc-from'>{t.validFrom}</Label>
            <Input id='doc-from' type='date' value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='doc-until'>{t.validUntil}</Label>
            <Input
              id='doc-until'
              type='date'
              min={validFrom || undefined}
              value={validUntil}
              aria-invalid={invalidRange}
              onChange={(e) => setValidUntil(e.target.value)}
            />
          </div>
          <label className='flex items-center gap-2 text-sm sm:col-span-2'>
            <Checkbox checked={allOwners} onCheckedChange={(v) => setAllOwners(v === true)} />
            {t.signedByAllOwners}
          </label>
          <label className='flex items-center gap-2 text-sm sm:col-span-2'>
            <Checkbox checked={medallion} onCheckedChange={(v) => setMedallion(v === true)} />
            {t.medallionGuaranteed}
          </label>
        </div>
        <DialogFooter>
          <Button disabled={upload.isPending || invalidRange} onClick={() => upload.mutate(undefined)}>
            {upload.isPending ? <Loader2 className='animate-spin' /> : <FileUp />} {t.upload}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Approve (optional note), reject (note required) or revoke one document. */
function ReviewDialog({
  accountId,
  review,
  onClose,
}: {
  accountId: number
  review: Review | null
  onClose: () => void
}) {
  const t = useMessages(accounts).documents
  const { effectiveName } = useCurrentUser()
  const [note, setNote] = useState('')
  const invalidate = [qk.authorizations(accountId), ['orders']]
  const done = () => {
    setNote('')
    onClose()
  }
  const approve = useApiMutation(
    (id: number) => iam.approveAuthorization(id, note.trim() || undefined, effectiveName),
    { invalidate, success: t.approved, onSuccess: done }
  )
  const reject = useApiMutation((id: number) => iam.rejectAuthorization(id, note.trim(), effectiveName), {
    invalidate,
    success: t.rejected,
    onSuccess: done,
  })
  const revoke = useApiMutation((id: number) => iam.revokeAuthorization(id), {
    invalidate,
    success: t.revoked,
    onSuccess: done,
  })
  if (!review) return null
  const name = docName(review.doc)
  const onOpenChange = (o: boolean) => !o && done()

  if (review.kind === 'revoke')
    return (
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title={t.revokeDialog.title(name)}
        desc={t.revokeDialog.desc}
        confirmText={t.revokeDialog.confirm}
        destructive
        isLoading={revoke.isPending}
        handleConfirm={() => revoke.mutate(review.doc.id)}
      />
    )

  const isReject = review.kind === 'reject'
  const m = isReject ? t.rejectDialog : t.approveDialog
  const mutation = isReject ? reject : approve
  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={m.title(name)}
      desc={m.desc}
      confirmText={m.confirm}
      destructive={isReject}
      disabled={isReject && !note.trim()}
      isLoading={mutation.isPending}
      handleConfirm={() => mutation.mutate(review.doc.id)}
    >
      <div className='grid gap-2'>
        <Label htmlFor='review-note'>{m.note}</Label>
        <Textarea
          id='review-note'
          value={note}
          placeholder={m.notePlaceholder}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </ConfirmDialog>
  )
}

export function DocumentsTab({ accountId }: { accountId: number }) {
  const { data, isLoading } = useAuthorizations(accountId)
  const t = useMessages(accounts).documents
  const c = useMessages(common)
  const { isHO } = useCurrentUser()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [review, setReview] = useState<Review | null>(null)
  const pending = (data ?? []).filter((a) => a.status === 'ADA_PENDING').length
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
        <CardDescription>{t.description}</CardDescription>
        <CardAction>
          <Button onClick={() => setUploadOpen(true)}>
            <FileUp /> {t.upload}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className='space-y-3'>
        {pending > 0 && (
          <Alert className='border-amber-500/40 bg-amber-500/5'>
            <AlertDescription className='text-amber-800 dark:text-amber-300'>
              {t.awaitingReview(pending)}
              {!isHO && ` · ${c.gate.hoOnly}`}
            </AlertDescription>
          </Alert>
        )}
        <DataTable
          columns={getColumns(t, { isHO, hoOnly: c.gate.hoOnly, onReview: setReview })}
          data={data}
          loading={isLoading}
          toolbar={false}
          emptyText={t.empty}
        />
      </CardContent>
      <UploadDialog key={String(uploadOpen)} accountId={accountId} open={uploadOpen} onOpenChange={setUploadOpen} />
      <ReviewDialog accountId={accountId} review={review} onClose={() => setReview(null)} />
    </Card>
  )
}
