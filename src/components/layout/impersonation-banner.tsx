import { Drama, X } from 'lucide-react'
import { useImpersonation } from '@/hooks/use-impersonation'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { Button } from '@/components/ui/button'

/**
 * Full-width strip above every page while the signed-in user acts as someone else. It is h-10
 * (2.5rem); AuthenticatedLayout sets --banner-h to that so the sticky page header sits below it.
 */
export function ImpersonationBanner() {
  const { username, impersonating, stop } = useImpersonation()
  const { session } = useMessages(common)
  if (!impersonating) return null
  return (
    <div
      role='status'
      className='sticky top-0 z-[60] flex h-10 items-center justify-center gap-3 border-b border-amber-600/30 bg-amber-400 px-4 text-sm font-medium text-amber-950 dark:bg-amber-500'
    >
      <Drama className='size-4 shrink-0' />
      <span className='truncate'>{session.banner(username, impersonating)}</span>
      <span aria-hidden>·</span>
      <Button
        size='sm'
        variant='outline'
        className='h-7 border-amber-900/30 bg-amber-50/60 text-amber-950 hover:bg-amber-50'
        onClick={stop}
      >
        <X /> {session.stop}
      </Button>
    </div>
  )
}
