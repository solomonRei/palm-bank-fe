import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { errorMessage, iam } from '@/lib/api/client'
import { getMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useSession } from '@/stores/session-store'

/**
 * Start impersonating after IAM confirms it (403 IMPERSONATION_DENIED otherwise), stop it, or switch
 * the signed-in user. Query caches are reset in main.tsx whenever the session changes.
 */
export function useImpersonation() {
  const { username, impersonating, impersonate, stopImpersonating, signIn } = useSession()
  const start = useMutation({
    mutationFn: (target: string) => iam.checkImpersonation(username, target),
    onSuccess: (r, target) => {
      if (r.allowed === false) return
      impersonate(target)
      toast.success(getMessages(common).session.nowActingAs(target))
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
  return {
    username,
    impersonating,
    start: (target: string) => start.mutate(target),
    pending: start.isPending,
    stop: () => {
      stopImpersonating()
      toast.success(getMessages(common).session.stopped)
    },
    signIn: (user: string) => {
      if (user === username && !impersonating) return
      signIn(user)
      toast.success(getMessages(common).session.signedInAs(user))
    },
  }
}
