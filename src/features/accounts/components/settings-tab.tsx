import { Link } from '@tanstack/react-router'
import { Lock, ShieldCheck } from 'lucide-react'
import { iam } from '@/lib/api/client'
import { qk, useApiMutation, useEffectivePolicies } from '@/lib/api/hooks'
import type { Account, AccountConfiguration } from '@/lib/api/types'
import { dateTime, num } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useMessages } from '@/i18n'
import { accounts } from '@/i18n/messages/accounts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { PolicySourceBadge } from '@/components/status-badge'

const flags = [
  'achDepositEnabled',
  'achWithdrawalEnabled',
  'journalsInEnabled',
  'journalsOutEnabled',
  'securitiesTransferOutEnabled',
  'thirdPartyTransfersEnabled',
  'transfersSuspended',
] as const satisfies readonly (keyof AccountConfiguration)[]

export function SettingsTab({ account }: { account: Account }) {
  const { effectiveName, isHO } = useCurrentUser()
  const t = useMessages(accounts).settings
  const { data: policies } = useEffectivePolicies(account.id)
  const config = account.configuration

  const update = useApiMutation(
    (patch: Partial<AccountConfiguration>) =>
      iam.updateConfiguration(account.id, { ...patch, updatedBy: effectiveName }),
    { invalidate: [qk.accounts, qk.account(account.id)], success: t.updated }
  )

  return (
    <div className='grid gap-4 lg:grid-cols-2'>
      <Card>
        <CardHeader>
          <CardTitle>{t.title}</CardTitle>
          <CardDescription>
            {config.updatedBy ? t.lastChanged(config.updatedBy, dateTime(config.updatedAt)) : t.defaults}
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-1'>
          {!isHO && (
            <Alert className='mb-3'>
              <ShieldCheck />
              <AlertTitle>{t.hoRequired}</AlertTitle>
              <AlertDescription>
                {t.hoRequiredDesc(effectiveName)}
              </AlertDescription>
            </Alert>
          )}
          {flags.map((key) => (
            <label
              key={key}
              className={cn(
                'flex items-center justify-between gap-4 rounded-md px-2 py-2.5',
                isHO ? 'cursor-pointer hover:bg-muted/50' : 'cursor-not-allowed opacity-80'
              )}
              title={isHO ? undefined : t.hoRequired}
            >
              <span className='grid leading-tight'>
                <span className={key === 'transfersSuspended' ? 'font-medium text-destructive' : 'font-medium'}>
                  {t.flags[key].label}
                </span>
                <span className='text-xs text-muted-foreground'>{t.flags[key].hint}</span>
              </span>
              <Switch
                checked={Boolean(config[key])}
                disabled={!isHO || update.isPending}
                onCheckedChange={(v) => update.mutate({ [key]: v })}
              />
            </label>
          ))}
        </CardContent>
      </Card>

      <div className='space-y-4'>
        <Card>
          <CardHeader>
            <CardTitle>{t.restrictions}</CardTitle>
            <CardDescription>{t.restrictionsDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            {account.restrictions.length === 0 ? (
              <p className='text-sm text-muted-foreground'>{t.noRestrictions}</p>
            ) : (
              <ul className='space-y-2'>
                {account.restrictions.map((r) => (
                  <li key={r.code} className='flex items-start gap-2 text-sm'>
                    <Lock className='mt-0.5 size-4 text-amber-600' />
                    <span>
                      <span className='font-mono text-xs font-semibold'>{r.code}</span> {r.reason}
                      {r.since && <span className='block text-xs text-muted-foreground'>{t.since(dateTime(r.since))}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.limits}</CardTitle>
            <CardDescription>
              {t.limitsDesc} ·{' '}
              <Link to='/policies' className='text-primary hover:underline'>
                {t.editPolicies}
              </Link>
            </CardDescription>
          </CardHeader>
          <CardContent className='divide-y'>
            {(policies ?? []).map((p) => (
              <div key={p.key} className='flex items-center justify-between gap-2 py-2 text-sm'>
                <span className='font-mono text-xs'>{p.key}</span>
                <span className='flex items-center gap-2'>
                  <span className='font-medium tabular-nums'>{num(p.value)}</span>
                  <PolicySourceBadge source={p.source} />
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
