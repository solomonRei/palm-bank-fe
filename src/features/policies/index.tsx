import { useState } from 'react'
import { Code2, Layers, Loader2, Plus, ShieldCheck, X } from 'lucide-react'
import { policies } from '@/lib/api/client'
import { useApiMutation, useEffectivePolicies, usePolicyCatalog } from '@/lib/api/hooks'
import type { PolicyCatalogItem, PolicyScope } from '@/lib/api/types'
import { dateTime, num } from '@/lib/format'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useEffectiveUsername } from '@/stores/session-store'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Skeleton } from '@/components/ui/skeleton'
import { AppHeader, PageTitle } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { AccountSelect } from '@/components/pickers/account-select'
import { PolicySourceBadge, StatusBadge } from '@/components/status-badge'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useEnumLabel } from '@/i18n/enum'
import { RoleGate } from '@/components/role-gate'
import { policies as policiesMessages } from '@/i18n/messages/policies'

/** Scope label comes from the shared enum labels, the hint from the policies messages. */
const SCOPES: { value: PolicyScope; options?: string[] }[] = [
  { value: 'ACCOUNT' },
  {
    value: 'REGISTRATION_TYPE',
    options: ['INDIVIDUAL', 'JOINT', 'IRA_TRADITIONAL', 'IRA_ROTH', 'IRA_SIMPLE', 'IRA_INHERITED', 'CUSTODIAL_UTMA', 'TRUST'],
  },
  { value: 'ACCOUNT_TYPE', options: ['CURRENT', 'BROKERAGE', 'CUSTODY'] },
  { value: 'GLOBAL' },
]

function OverrideDialog({
  policy,
  onOpenChange,
}: {
  policy: PolicyCatalogItem | null
  onOpenChange: (o: boolean) => void
}) {
  const operator = useEffectiveUsername()
  const t = useMessages(policiesMessages)
  const label = useEnumLabel()
  const hints = t.scopeHints as Record<string, string>
  const [scope, setScope] = useState<PolicyScope>('ACCOUNT')
  const [scopeValue, setScopeValue] = useState('')
  const [value, setValue] = useState('')
  const def = SCOPES.find((s) => s.value === scope)!
  const save = useApiMutation(
    () =>
      policies.put(policy!.key, {
        scope,
        scopeValue: scope === 'GLOBAL' ? undefined : scopeValue,
        value: Number(value),
        updatedBy: operator,
      }),
    {
      invalidate: [['policies']],
      success: t.overrideSaved,
      onSuccess: () => onOpenChange(false),
    }
  )
  return (
    <Dialog open={!!policy} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.dialog.title(policy?.key ?? '')}</DialogTitle>
          <DialogDescription>{policy?.description}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-4'>
          <div className='grid gap-2'>
            <Label>{t.dialog.scope}</Label>
            <Select value={scope} onValueChange={(v) => (setScope(v as PolicyScope), setScopeValue(''))}>
              <SelectTrigger className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCOPES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {label(s.value)}
                    <span className='text-xs text-muted-foreground'>{hints[s.value]}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {scope === 'ACCOUNT' && (
            <div className='grid gap-2'>
              <Label>{t.dialog.account}</Label>
              <AccountSelect value={scopeValue ? Number(scopeValue) : undefined} onChange={(id) => setScopeValue(String(id))} />
            </div>
          )}
          {def.options && (
            <div className='grid gap-2'>
              <Label>{label(def.value)}</Label>
              <Select value={scopeValue || undefined} onValueChange={setScopeValue}>
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder={t.dialog.select} />
                </SelectTrigger>
                <SelectContent>
                  {def.options.map((o) => (
                    <SelectItem key={o} value={o}>
                      {label(o)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className='grid gap-2'>
            <Label htmlFor='value'>{t.dialog.value}</Label>
            <Input id='value' type='number' min={0} step='any' placeholder={String(policy?.codeDefault ?? '')} value={value} onChange={(e) => setValue(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={save.isPending || value === '' || (scope !== 'GLOBAL' && !scopeValue)}
            onClick={() => save.mutate(undefined)}
          >
            {save.isPending && <Loader2 className='animate-spin' />} {t.dialog.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PolicyCard({ policy, onAdd, canEdit }: { policy: PolicyCatalogItem; onAdd: () => void; canEdit: boolean }) {
  const operator = useEffectiveUsername()
  const t = useMessages(policiesMessages)
  const c = useMessages(common)
  const label = useEnumLabel()
  const remove = useApiMutation(
    (o: { scope: PolicyScope; scopeValue?: string | null }) =>
      policies.remove(policy.key, o.scope, o.scopeValue ?? undefined, operator),
    { invalidate: [['policies']], success: t.overrideRemoved }
  )
  const byType = Object.entries(policy.codeDefaultsByAccountType)
  return (
    <Card className='gap-3'>
      <CardHeader className='flex flex-row items-start justify-between gap-2'>
        <div className='space-y-1'>
          <CardTitle className='font-mono text-sm'>{policy.key}</CardTitle>
          <CardDescription>{policy.description}</CardDescription>
        </div>
        <RoleGate allowed={canEdit} reason={c.gate.hoOnly}>
          <Button variant='ghost' size='icon' className='size-8 shrink-0' disabled={!canEdit} onClick={onAdd} title={t.addOverride}>
            <Plus />
          </Button>
        </RoleGate>
      </CardHeader>
      <CardContent className='space-y-2 text-sm'>
        <div className='flex flex-wrap items-center gap-2'>
          <Code2 className='size-4 text-muted-foreground' />
          <span className='text-muted-foreground'>{t.codeDefault}</span>
          <span className='font-semibold tabular-nums'>{num(policy.codeDefault)}</span>
          {byType.map(([type, v]) => (
            <Badge key={type} variant='outline' className='text-[10px]'>
              {label(type)} {num(v)}
            </Badge>
          ))}
        </div>
        {policy.overrides.map((o) => (
          <div key={o.scope + o.scopeValue} className='flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5'>
            <Layers className='size-4 text-primary' />
            <StatusBadge value={o.scope} dot={false} />
            {o.scopeValue && <span className='font-mono text-xs'>{o.scope === 'ACCOUNT' ? `#${o.scopeValue}` : o.scopeValue}</span>}
            <span className='font-semibold tabular-nums'>{num(o.value)}</span>
            <span className='ms-auto truncate text-xs text-muted-foreground' title={dateTime(o.updatedAt)}>
              {o.updatedBy}
            </span>
            <Button
              variant='ghost'
              size='icon'
              className='size-6'
              disabled={!canEdit || remove.isPending}
              onClick={() => remove.mutate({ scope: o.scope, scopeValue: o.scopeValue })}
              title={t.removeOverride}
            >
              <X className='size-3.5' />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export function Policies() {
  const { effectiveName: operator, isHO } = useCurrentUser()
  const t = useMessages(policiesMessages)
  const { data: catalog, isLoading } = usePolicyCatalog()
  const [accountId, setAccountId] = useState(5)
  const { data: effective } = useEffectivePolicies(accountId)
  const [editing, setEditing] = useState<PolicyCatalogItem | null>(null)

  return (
    <>
      <AppHeader />
      <Main className='space-y-4'>
        <PageTitle
          title={t.title}
          description={t.description}
        />
        {!isHO && (
          <Alert>
            <ShieldCheck />
            <AlertTitle>{t.readOnly(operator)}</AlertTitle>
            <AlertDescription>{t.readOnlyDesc}</AlertDescription>
          </Alert>
        )}
        <div className='grid gap-4 xl:grid-cols-3'>
          <div className='grid gap-4 md:grid-cols-2 xl:col-span-2'>
            {isLoading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className='h-36' />)}
            {(catalog ?? []).map((p) => (
              <PolicyCard key={p.key} policy={p} canEdit={isHO} onAdd={() => setEditing(p)} />
            ))}
          </div>
          <Card className='h-fit xl:sticky xl:top-20'>
            <CardHeader>
              <CardTitle>{t.effective}</CardTitle>
              <CardDescription>{t.effectiveDesc}</CardDescription>
            </CardHeader>
            <CardContent className='space-y-3'>
              <AccountSelect value={accountId} onChange={setAccountId} />
              <div className='divide-y'>
                {(effective ?? []).map((p) => (
                  <div key={p.key} className='flex items-center justify-between gap-2 py-2 text-sm'>
                    <span className='truncate font-mono text-xs'>{p.key}</span>
                    <span className='flex shrink-0 items-center gap-2'>
                      <span className='font-medium tabular-nums'>{num(p.value)}</span>
                      <PolicySourceBadge source={p.source} />
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </Main>
      <OverrideDialog key={editing?.key} policy={editing} onOpenChange={(o) => !o && setEditing(null)} />
    </>
  )
}
