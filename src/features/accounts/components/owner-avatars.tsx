import type { Owner } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { useEnumLabel } from '@/i18n/enum'

const palette = [
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'bg-rose-500/15 text-rose-700 dark:text-rose-300',
]

export function OwnerAvatars({ owners, size = 'sm' }: { owners: Owner[]; size?: 'sm' | 'lg' }) {
  const label = useEnumLabel()
  return (
    <div className='flex -space-x-2'>
      {owners.map((o) => (
        <span
          key={o.partyId}
          title={`${o.alias} · ${label(o.role)}`}
          className={cn(
            'flex items-center justify-center rounded-full font-semibold ring-2 ring-background',
            size === 'sm' ? 'size-8 text-xs' : 'size-12 text-sm',
            palette[o.partyId % palette.length]
          )}
        >
          {o.alias.replace(/^(Client|Minor|Edu)-?/, '').slice(0, 2) || o.alias.slice(0, 2)}
        </span>
      ))}
    </div>
  )
}
