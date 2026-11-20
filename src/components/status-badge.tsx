import { cn } from '@/lib/utils'
import { useEnumLabel } from '@/i18n/enum'

const tone = {
  green: 'bg-emerald-500/12 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400',
  blue: 'bg-sky-500/12 text-sky-700 ring-sky-600/20 dark:text-sky-400',
  violet: 'bg-violet-500/12 text-violet-700 ring-violet-600/20 dark:text-violet-400',
  amber: 'bg-amber-500/15 text-amber-700 ring-amber-600/25 dark:text-amber-400',
  red: 'bg-red-500/12 text-red-700 ring-red-600/20 dark:text-red-400',
  gray: 'bg-muted text-muted-foreground ring-border',
} as const
type Tone = keyof typeof tone

const toneByValue: Record<string, Tone> = {
  // order status
  DRAFT: 'gray',
  ELIGIBLE: 'blue',
  INELIGIBLE: 'red',
  QUEUED: 'violet',
  PROCESSING: 'amber',
  COMPLETED: 'green',
  REJECTED: 'red',
  RETURNED: 'red',
  CANCELED: 'gray',
  FAILED: 'red',
  // ledger transaction
  PENDING: 'amber',
  SETTLED: 'green',
  // alert
  INFO: 'blue',
  WARNING: 'amber',
  CRITICAL: 'red',
  OPEN: 'amber',
  ACKNOWLEDGED: 'blue',
  RESOLVED: 'green',
  // accounts, KYC, bank links, authorizations
  ACTIVE: 'green',
  APPROVED: 'green',
  VERIFIED: 'green',
  FROZEN: 'blue',
  CLOSED: 'gray',
  PENDING_VERIFICATION: 'amber',
  QUEUED_FOR_REVIEW: 'amber',
  CANCELED_BY_USER: 'gray',
  EXPIRED: 'gray',
  CONSUMED: 'violet',
  REVOKED: 'gray',
  // account document approval (ADA) and document requirements of an order
  ADA_PENDING: 'amber',
  ADA_APPROVED: 'green',
  ADA_REJECTED: 'red',
  ADA_EXPIRED: 'gray',
  USED: 'gray',
  MISSING: 'red',
  PENDING_ADA: 'amber',
  OVERRIDDEN: 'violet',
  // roles
  HO: 'violet',
  FA: 'blue',
  CLIENT: 'green',
  // misc
  SENT: 'green',
  MUTED: 'gray',
  SKIPPED: 'gray',
  BUY: 'green',
  SELL: 'red',
  CODE: 'gray',
  GLOBAL: 'blue',
  ACCOUNT: 'violet',
  ACCOUNT_TYPE: 'amber',
  REGISTRATION_TYPE: 'green',
  REGULAR: 'green',
  HALTED: 'red',
  PRE: 'amber',
  POST: 'violet',
  CLOSED_SESSION: 'gray',
}

export function StatusBadge({
  value,
  className,
  dot = true,
  label,
}: {
  value: string | null | undefined
  className?: string
  dot?: boolean
  label?: string
}) {
  const label_ = useEnumLabel()
  if (!value) return <span className='text-muted-foreground'>—</span>
  const t = tone[toneByValue[value] ?? 'gray']
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        t,
        className
      )}
    >
      {dot && <span className='size-1.5 rounded-full bg-current opacity-80' />}
      {label ?? label_(value)}
    </span>
  )
}

/** Policy value source as returned by EligibilityService: "CODE", "CODE (ACCOUNT_TYPE=X)", "ACCOUNT=5"… */
export function PolicySourceBadge({ source }: { source: string }) {
  const label = useEnumLabel()
  const layer = source.startsWith('CODE') ? 'CODE' : source.split('=')[0]
  // "CODE (ACCOUNT_TYPE=BROKERAGE)" -> "Code · Brokerage", "REGISTRATION_TYPE=IRA_ROTH" -> "Registration type · Roth IRA"
  const value = source.match(/=([A-Z0-9_]+)/)?.[1]
  const text = value ? `${label(layer)} · ${/^\d+$/.test(value) ? `#${value}` : label(value)}` : label(layer)
  return <StatusBadge value={layer} label={text} dot={false} />
}
