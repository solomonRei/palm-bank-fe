import { useAccounts } from '@/lib/api/hooks'
import { useMessages } from '@/i18n'
import { useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function AccountSelect({
  value,
  onChange,
  placeholder,
  id,
  filter,
}: {
  value?: number
  onChange: (id: number) => void
  placeholder?: string
  id?: string
  filter?: (a: { id: number; accountType: string }) => boolean
}) {
  const { data = [] } = useAccounts()
  const t = useMessages(accounts).picker
  const label = useEnumLabel()
  return (
    <Select value={value ? String(value) : undefined} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger id={id} className='w-full'>
        <SelectValue placeholder={placeholder ?? t.placeholder} />
      </SelectTrigger>
      <SelectContent position='popper' className='max-h-80'>
        {data.filter((a) => (filter ? filter(a) : true)).map((a) => (
          <SelectItem key={a.id} value={String(a.id)}>
            <span className='font-medium tabular-nums'>#{a.id}</span>
            <span>{a.owners.map((o) => o.alias).join(' & ')}</span>
            <span className='text-xs text-muted-foreground'>
              {label(a.accountType)} · {label(a.registrationType)}
              {a.status !== 'ACTIVE' && ` · ${label(a.status)}`}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
