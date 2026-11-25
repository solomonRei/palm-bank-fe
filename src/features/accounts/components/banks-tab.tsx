import { useState } from 'react'
import { BadgeCheck, Building2, Coins, Landmark, Link2, Loader2, Trash2, TriangleAlert } from 'lucide-react'
import { iam } from '@/lib/api/client'
import { qk, useApiMutation, useBanks } from '@/lib/api/hooks'
import type { BankRelationship, CreateBankRelationship } from '@/lib/api/types'
import { dateTime } from '@/lib/format'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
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
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/stat-card'
import { StatusBadge } from '@/components/status-badge'

function LinkBankDialog({
  accountId,
  defaultOwner,
  open,
  onOpenChange,
}: {
  accountId: number
  defaultOwner: string
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const t = useMessages(accounts).banks
  const label = useEnumLabel()
  const [form, setForm] = useState<CreateBankRelationship>({
    accountOwnerName: defaultOwner,
    bankName: 'Demo Savings Bank',
    routingNumber: '021000021',
    accountNumber: '',
    bankAccountType: 'CHECKING',
    nickname: '',
  })
  const set = (k: keyof CreateBankRelationship) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))
  const link = useApiMutation(() => iam.linkBank(accountId, form), {
    invalidate: [qk.banks(accountId)],
    success: t.linked,
    onSuccess: () => onOpenChange(false),
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.dialogTitle}</DialogTitle>
          <DialogDescription>
            {t.dialogDesc}
          </DialogDescription>
        </DialogHeader>
        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='grid gap-2 sm:col-span-2'>
            <Label htmlFor='owner'>{t.ownerName}</Label>
            <Input id='owner' value={form.accountOwnerName} onChange={set('accountOwnerName')} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='bank'>{t.bank}</Label>
            <Input id='bank' value={form.bankName} onChange={set('bankName')} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='routing'>{t.routingNumber}</Label>
            <Input id='routing' inputMode='numeric' value={form.routingNumber} onChange={set('routingNumber')} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='acct'>{t.accountNumber}</Label>
            <Input id='acct' inputMode='numeric' placeholder={t.accountNumberPlaceholder} value={form.accountNumber} onChange={set('accountNumber')} />
          </div>
          <div className='grid gap-2'>
            <Label>{t.type}</Label>
            <Select
              value={form.bankAccountType}
              onValueChange={(v) => setForm((f) => ({ ...f, bankAccountType: v as 'CHECKING' }))}
            >
              <SelectTrigger className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='CHECKING'>{label('CHECKING')}</SelectItem>
                <SelectItem value='SAVINGS'>{label('SAVINGS')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-2 sm:col-span-2'>
            <Label htmlFor='nick'>{t.nickname}</Label>
            <Input id='nick' placeholder={t.optional} value={form.nickname} onChange={set('nickname')} />
          </div>
        </div>
        <p className='text-xs text-muted-foreground'>{t.sandboxNote}</p>
        <DialogFooter>
          <Button disabled={link.isPending || !/^\d{4,17}$/.test(form.accountNumber)} onClick={() => link.mutate(undefined)}>
            {link.isPending ? <Loader2 className='animate-spin' /> : <Link2 />} {t.linkBank}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function BankCard({ accountId, bank }: { accountId: number; bank: BankRelationship }) {
  const t = useMessages(accounts).banks
  const c = useMessages(common)
  const label = useEnumLabel()
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [removeOpen, setRemoveOpen] = useState(false)
  const invalidate = [qk.banks(accountId)]
  const peek = useApiMutation(() => iam.microDeposits(accountId, bank.id), {
    onSuccess: (r) => {
      setA(String(r.amounts[0]))
      setB(String(r.amounts[1]))
    },
    success: t.peeked,
  })
  const verify = useApiMutation(() => iam.verifyBank(accountId, bank.id, [Number(a), Number(b)]), {
    invalidate,
    success: (r) => (r.status === 'APPROVED' ? t.verified : t.notMatched(r.verificationAttempts)),
  })
  const remove = useApiMutation(() => iam.removeBank(accountId, bank.id), {
    invalidate,
    success: t.removed,
    onSuccess: () => setRemoveOpen(false),
  })
  const pending = bank.status === 'PENDING'

  return (
    <Card>
      <CardHeader className='flex flex-row items-start gap-3'>
        <span className='flex size-10 items-center justify-center rounded-lg bg-muted'>
          <Landmark className='size-5' />
        </span>
        <div className='flex-1 space-y-1'>
          <CardTitle className='flex flex-wrap items-center gap-2'>
            {bank.nickname || bank.bankName}
            <StatusBadge value={bank.status} />
          </CardTitle>
          <CardDescription>
            {bank.bankName} · {label(bank.bankAccountType).toLowerCase()} ••{bank.accountNumberLast4} · {t.routing(bank.routingNumber)}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className='space-y-3 text-sm'>
        <div className='flex flex-wrap gap-2'>
          <Badge variant='outline'>
            <Building2 /> {bank.accountOwnerName}
          </Badge>
          {bank.ownerNameMatches ? (
            <Badge variant='outline' className='border-emerald-500/40 text-emerald-700 dark:text-emerald-400'>
              <BadgeCheck /> {t.nameMatches}
            </Badge>
          ) : (
            <Badge variant='outline' className='border-amber-500/40 text-amber-700 dark:text-amber-400'>
              <TriangleAlert /> {t.nameMismatch}
            </Badge>
          )}
        </div>
        <p className='text-xs text-muted-foreground'>
          {t.linkedAt(dateTime(bank.createdAt))}
          {bank.approvedAt && ` · ${t.approvedAt(dateTime(bank.approvedAt))}`}
          {bank.verificationAttempts > 0 && ` · ${t.attempts(bank.verificationAttempts)}`}
        </p>
        {pending && (
          <div className='space-y-2 rounded-md border border-dashed p-3'>
            <p className='font-medium'>{t.confirmMicro}</p>
            <div className='flex gap-2'>
              <Input inputMode='decimal' placeholder='0.12' value={a} onChange={(e) => setA(e.target.value)} />
              <Input inputMode='decimal' placeholder='0.34' value={b} onChange={(e) => setB(e.target.value)} />
            </div>
            <div className='flex flex-wrap gap-2'>
              <Button size='sm' disabled={!a || !b || verify.isPending} onClick={() => verify.mutate(undefined)}>
                {verify.isPending && <Loader2 className='animate-spin' />} {t.verify}
              </Button>
              <Button size='sm' variant='ghost' disabled={peek.isPending} onClick={() => peek.mutate(undefined)}>
                <Coins /> {t.peek}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button variant='ghost' size='sm' className='ms-auto text-destructive' onClick={() => setRemoveOpen(true)}>
          <Trash2 /> {c.actions.remove}
        </Button>
      </CardFooter>
      <ConfirmDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        title={t.removeTitle}
        desc={t.removeDesc(bank.accountNumberLast4)}
        confirmText={c.actions.remove}
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => remove.mutate(undefined)}
      />
    </Card>
  )
}

export function BanksTab({ accountId, ownerName }: { accountId: number; ownerName: string }) {
  const { data, isLoading } = useBanks(accountId)
  const t = useMessages(accounts).banks
  const [open, setOpen] = useState(false)
  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <p className='text-sm text-muted-foreground'>
          {t.intro}
        </p>
        <Button onClick={() => setOpen(true)}>
          <Link2 /> {t.linkBank}
        </Button>
      </div>
      {!isLoading && !data?.length && (
        <EmptyState icon={Landmark} title={t.emptyTitle}>
          {t.emptyDesc}
        </EmptyState>
      )}
      <div className='grid gap-4 md:grid-cols-2'>
        {(data ?? []).map((b) => (
          <BankCard key={b.id} accountId={accountId} bank={b} />
        ))}
      </div>
      <LinkBankDialog accountId={accountId} defaultOwner={ownerName} open={open} onOpenChange={setOpen} />
    </div>
  )
}
