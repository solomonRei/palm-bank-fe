import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, FlaskConical, Loader2 } from 'lucide-react'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { orders as ordersMessages } from '@/i18n/messages/orders'
import { orders } from '@/lib/api/client'
import { useApiMutation, useAssets, useBanks } from '@/lib/api/hooks'
import type { CreateAch, CreateJournal, Eligibility } from '@/lib/api/types'
import { useEffectiveUsername } from '@/stores/session-store'
import { Button } from '@/components/ui/button'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AccountSelect } from '@/components/pickers/account-select'
import { ref } from '../meta'
import { EligibilityPanel } from './eligibility-panel'

export type CreateKind = 'journal' | 'ach'

/**
 * Creates a DRAFT order. "Dry run" asks the eligibility rule chain without saving anything,
 * so a user can see why a transfer would be refused before creating it.
 */
export function CreateOrderDialog({
  open,
  kind,
  onOpenChange,
  defaultAccountId,
}: {
  open: boolean
  kind: CreateKind
  onOpenChange: (open: boolean) => void
  defaultAccountId?: number
}) {
  const navigate = useNavigate()
  const operator = useEffectiveUsername()
  const [tab, setTab] = useState<CreateKind>(kind)
  const [dryRun, setDryRun] = useState<Eligibility | null>(null)
  const t = useMessages(ordersMessages).create
  const label = useEnumLabel()

  // journal
  const [from, setFrom] = useState<number | undefined>(defaultAccountId)
  const [to, setTo] = useState<number>()
  const [asset, setAsset] = useState('USD')
  const [quantity, setQuantity] = useState('')
  // ach
  const [achAccount, setAchAccount] = useState<number | undefined>(defaultAccountId)
  const [bank, setBank] = useState<number>()
  const [direction, setDirection] = useState<'INCOMING' | 'OUTGOING'>('INCOMING')
  const [amount, setAmount] = useState('')
  const [taxYear, setTaxYear] = useState('')

  const { data: assets = [] } = useAssets()
  const { data: banks = [] } = useBanks(achAccount ?? 0)

  const journal: CreateJournal | null =
    from && to && asset && Number(quantity) > 0
      ? { fromAccountId: from, toAccountId: to, assetCode: asset, quantity: Number(quantity), createdBy: operator }
      : null
  const ach: CreateAch | null =
    achAccount && bank && Number(amount) > 0
      ? {
          accountId: achAccount,
          bankRelationshipId: bank,
          direction,
          amount: Number(amount),
          createdBy: operator,
          iraTaxYear: taxYear ? Number(taxYear) : undefined,
        }
      : null

  const check = useApiMutation(
    () => (tab === 'journal' ? orders.checkJournal(journal!) : orders.checkAch(ach!)),
    { onSuccess: (r) => setDryRun(r) }
  )
  const create = useApiMutation(
    () => (tab === 'journal' ? orders.createJournal(journal!) : orders.createAch(ach!)),
    {
      invalidate: [['orders']],
      success: (o) => t.created(ref(o)),
      onSuccess: (o) => {
        onOpenChange(false)
        navigate({ to: '/orders/$orderId', params: { orderId: String(o.id) } })
      },
    }
  )
  const ready = tab === 'journal' ? !!journal : !!ach

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>
            {t.descBefore}
            <span className='font-medium text-foreground'>{operator}</span>
            {t.descAfter}
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => {
            if (v === 'journal') {
              // journals have their own step-by-step page
              onOpenChange(false)
              navigate({ to: '/orders/new', search: { accountId: achAccount } })
              return
            }
            setTab(v as CreateKind)
            setDryRun(null)
          }}
        >
          <TabsList className='grid w-full grid-cols-2'>
            <TabsTrigger value='journal'>
              <ArrowLeftRight /> {t.journal}
            </TabsTrigger>
            <TabsTrigger value='ach'>
              <ArrowDownToLine /> {t.achTransfer}
            </TabsTrigger>
          </TabsList>

          <TabsContent value='journal' className='mt-4 grid gap-4 sm:grid-cols-2'>
            <div className='grid gap-2'>
              <Label>{t.fromAccount}</Label>
              <AccountSelect
                value={from}
                filter={(a) => a.id !== to}
                onChange={(v) => {
                  setFrom(v)
                  if (v === to) setTo(undefined)
                  setDryRun(null)
                }}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t.toAccount}</Label>
              <AccountSelect value={to} filter={(a) => a.id !== from} onChange={(v) => (setTo(v), setDryRun(null))} />
            </div>
            <div className='grid gap-2'>
              <Label>{t.asset}</Label>
              <Select value={asset} onValueChange={(v) => (setAsset(v), setDryRun(null))}>
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assets.map((a) => (
                    <SelectItem key={a.code} value={a.code}>
                      <span className='font-medium'>{a.code}</span>
                      <span className='text-muted-foreground'>{a.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='qty'>{assets.find((a) => a.code === asset)?.type === 'CASH' ? t.amount : t.shares}</Label>
              <Input
                id='qty'
                type='number'
                min={0}
                step='any'
                inputMode='decimal'
                placeholder='0.00'
                value={quantity}
                onChange={(e) => (setQuantity(e.target.value), setDryRun(null))}
              />
            </div>
          </TabsContent>

          <TabsContent value='ach' className='mt-4 grid gap-4 sm:grid-cols-2'>
            <div className='grid gap-2 sm:col-span-2'>
              <Label>{t.direction}</Label>
              <RadioGroup
                value={direction}
                onValueChange={(v) => (setDirection(v as 'INCOMING'), setDryRun(null))}
                className='grid grid-cols-2 gap-2'
              >
                {(
                  [
                    ['INCOMING', t.deposit, t.bankToBrokerage, ArrowDownToLine],
                    ['OUTGOING', t.withdrawal, t.brokerageToBank, ArrowUpFromLine],
                  ] as const
                ).map(([v, label, hint, Icon]) => (
                  <Label
                    key={v}
                    htmlFor={`dir-${v}`}
                    className='flex cursor-pointer items-center gap-3 rounded-md border p-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5'
                  >
                    <RadioGroupItem id={`dir-${v}`} value={v} />
                    <Icon className='size-4 text-muted-foreground' />
                    <span className='grid leading-tight'>
                      <span>{label}</span>
                      <span className='text-xs font-normal text-muted-foreground'>{hint}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
            </div>
            <div className='grid gap-2'>
              <Label>{t.account}</Label>
              <AccountSelect
                value={achAccount}
                onChange={(v) => (setAchAccount(v), setBank(undefined), setDryRun(null))}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t.linkedBank}</Label>
              <Select
                value={bank ? String(bank) : undefined}
                onValueChange={(v) => (setBank(Number(v)), setDryRun(null))}
                disabled={!achAccount}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder={banks.length ? t.selectBank : t.noBanks} />
                </SelectTrigger>
                <SelectContent>
                  {banks.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.nickname || b.bankName} ••{b.accountNumberLast4}
                      <span className='text-xs text-muted-foreground'>{label(b.status).toLowerCase()}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='amount'>{t.amountUsd}</Label>
              <Input
                id='amount'
                type='number'
                min={0}
                step='0.01'
                inputMode='decimal'
                placeholder='0.00'
                value={amount}
                onChange={(e) => (setAmount(e.target.value), setDryRun(null))}
              />
              <p className='text-xs text-muted-foreground'>
                {t.sandboxHint}
              </p>
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='tax'>{t.iraTaxYear}</Label>
              <Input
                id='tax'
                type='number'
                placeholder={t.iraOnly}
                value={taxYear}
                onChange={(e) => (setTaxYear(e.target.value), setDryRun(null))}
              />
            </div>
          </TabsContent>
        </Tabs>

        {dryRun && <EligibilityPanel result={dryRun} />}

        <DialogFooter className='gap-2'>
          <Button variant='outline' disabled={!ready || check.isPending} onClick={() => check.mutate(undefined)}>
            {check.isPending ? <Loader2 className='animate-spin' /> : <FlaskConical />} {t.dryRun}
          </Button>
          <Button disabled={!ready || create.isPending} onClick={() => create.mutate(undefined)}>
            {create.isPending && <Loader2 className='animate-spin' />} {t.createDraft}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
