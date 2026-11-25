import { useState } from 'react'
import { BellOff, Loader2, Mail, MapPin, Phone, Save } from 'lucide-react'
import { iam } from '@/lib/api/client'
import { qk, useApiMutation, useProfile } from '@/lib/api/hooks'
import type { Owner, Profile } from '@/lib/api/types'
import { date, dateTime } from '@/lib/format'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import { StatusBadge } from '@/components/status-badge'
import { OwnerAvatars } from './owner-avatars'

const CHANNELS = ['EMAIL', 'SMS', 'PUSH'] as const

function ProfileForm({ profile }: { profile: Profile }) {
  const t = useMessages(accounts).profile
  const label = useEnumLabel()
  const [form, setForm] = useState(profile)
  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))
  const setAddr = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, address: { ...f.address, [k]: e.target.value } }))
  const channels = form.notificationPreferences?.channels ?? []

  const save = useApiMutation(
    () =>
      iam.updateProfile(profile.partyId, {
        givenName: form.givenName,
        familyName: form.familyName,
        email: form.email,
        phone: form.phone,
        address: form.address,
        riskTolerance: form.riskTolerance,
        investmentObjective: form.investmentObjective,
        employmentStatus: form.employmentStatus,
        notificationPreferences: form.notificationPreferences,
      }),
    {
      invalidate: [qk.profile(profile.partyId), ['alerts']],
      success: t.saved,
    }
  )

  return (
    <div className='grid gap-4 lg:grid-cols-3'>
      <Card className='lg:col-span-2'>
        <CardHeader>
          <CardTitle>{t.contact}</CardTitle>
          <CardDescription>{t.updated(dateTime(profile.updatedAt))}</CardDescription>
        </CardHeader>
        <CardContent className='grid gap-4 sm:grid-cols-2'>
          <div className='grid gap-2'>
            <Label>{t.givenName}</Label>
            <Input value={form.givenName ?? ''} onChange={set('givenName')} />
          </div>
          <div className='grid gap-2'>
            <Label>{t.familyName}</Label>
            <Input value={form.familyName ?? ''} onChange={set('familyName')} />
          </div>
          <div className='grid gap-2'>
            <Label className='flex items-center gap-1.5'><Mail className='size-3.5' /> {t.email}</Label>
            <Input type='email' value={form.email ?? ''} onChange={set('email')} />
          </div>
          <div className='grid gap-2'>
            <Label className='flex items-center gap-1.5'><Phone className='size-3.5' /> {t.phone}</Label>
            <Input value={form.phone ?? ''} onChange={set('phone')} />
          </div>
          <div className='grid gap-2 sm:col-span-2'>
            <Label className='flex items-center gap-1.5'><MapPin className='size-3.5' /> {t.address}</Label>
            <Input placeholder={t.street} value={form.address?.street ?? ''} onChange={setAddr('street')} />
            <div className='grid grid-cols-4 gap-2'>
              <Input className='col-span-2' placeholder={t.city} value={form.address?.city ?? ''} onChange={setAddr('city')} />
              <Input placeholder={t.state} value={form.address?.state ?? ''} onChange={setAddr('state')} />
              <Input placeholder={t.zip} value={form.address?.postalCode ?? ''} onChange={setAddr('postalCode')} />
            </div>
          </div>
          {(
            [
              ['employmentStatus', t.employment, ['EMPLOYED', 'SELF_EMPLOYED', 'UNEMPLOYED', 'RETIRED', 'STUDENT']],
              ['riskTolerance', t.riskTolerance, ['LOW', 'MEDIUM', 'HIGH']],
              ['investmentObjective', t.objective, ['CAPITAL_PRESERVATION', 'INCOME', 'GROWTH', 'SPECULATION']],
            ] as const
          ).map(([key, title, options]) => (
            <div key={key} className='grid gap-2'>
              <Label>{title}</Label>
              <Select value={form[key] ?? undefined} onValueChange={(v) => setForm((f) => ({ ...f, [key]: v }))}>
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder='—' />
                </SelectTrigger>
                <SelectContent>
                  {options.map((o) => (
                    <SelectItem key={o} value={o}>
                      {label(o)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          <div className='grid gap-2'>
            <Label>{t.alertChannels}</Label>
            <div className='flex h-9 items-center gap-4'>
              {CHANNELS.map((c) => (
                <label key={c} className='flex items-center gap-2 text-sm'>
                  <Checkbox
                    checked={channels.includes(c)}
                    onCheckedChange={(v) =>
                      setForm((f) => ({
                        ...f,
                        notificationPreferences: {
                          mutedAlertTypes: f.notificationPreferences?.mutedAlertTypes ?? [],
                          channels: v ? [...channels, c] : channels.filter((x) => x !== c),
                        },
                      }))
                    }
                  />
                  {label(c)}
                </label>
              ))}
            </div>
          </div>
          <div className='flex justify-end sm:col-span-2'>
            <Button disabled={save.isPending} onClick={() => save.mutate(undefined)}>
              {save.isPending ? <Loader2 className='animate-spin' /> : <Save />} {t.saveProfile}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.taxIdentity}</CardTitle>
        </CardHeader>
        <CardContent className='space-y-2 text-sm'>
          <div className='flex justify-between'><span className='text-muted-foreground'>{t.taxId}</span><span>{profile.taxIdType} •••{profile.taxIdLast4}</span></div>
          <div className='flex justify-between'><span className='text-muted-foreground'>{t.citizenship}</span><span>{profile.citizenship ?? '—'}</span></div>
          <div className='flex justify-between'><span className='text-muted-foreground'>{t.taxResidency}</span><span>{profile.taxResidency ?? '—'}</span></div>
          <div className='flex justify-between'><span className='text-muted-foreground'>{t.country}</span><span>{profile.address?.country ?? '—'}</span></div>
          {(profile.notificationPreferences?.mutedAlertTypes.length ?? 0) > 0 && (
            <div className='pt-2'>
              <p className='mb-1 flex items-center gap-1.5 text-muted-foreground'><BellOff className='size-3.5' /> {t.mutedAlerts}</p>
              <div className='flex flex-wrap gap-1'>
                {profile.notificationPreferences!.mutedAlertTypes.map((t) => (
                  <Badge key={t} variant='outline' className='text-[10px]'>{t}</Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function ProfileTab({ owners }: { owners: Owner[] }) {
  const [partyId, setPartyId] = useState(owners[0]?.partyId)
  const { data: profile, isLoading } = useProfile(partyId)
  const t = useMessages(accounts).profile
  const label = useEnumLabel()
  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap gap-2'>
        {owners.map((o) => (
          <button
            key={o.partyId}
            onClick={() => setPartyId(o.partyId)}
            className={`flex items-center gap-3 rounded-lg border p-3 text-start transition-colors hover:bg-accent ${
              o.partyId === partyId ? 'border-primary bg-primary/5' : ''
            }`}
          >
            <OwnerAvatars owners={[o]} />
            <span className='leading-tight'>
              <span className='block font-medium'>{o.alias}</span>
              <span className='text-xs text-muted-foreground'>
                {label(o.role)} · {label(o.partyType)}
                {o.dateOfBirth && ` · ${t.born(date(o.dateOfBirth))}`}
              </span>
            </span>
            <StatusBadge value={o.kycStatus} label={t.kyc(label(o.kycStatus))} />
          </button>
        ))}
      </div>
      {isLoading && <Skeleton className='h-80 w-full' />}
      {profile && <ProfileForm key={`${profile.partyId}-${profile.updatedAt}`} profile={profile} />}
    </div>
  )
}
