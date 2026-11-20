import { useUsers } from '@/lib/api/hooks'
import type { IamUser, Role } from '@/lib/api/types'
import { useSession } from '@/stores/session-store'

/**
 * The signed-in user, the impersonated one and the effective user whose roles gate the UI
 * (the backend enforces the same rules; the UI only hides what would be refused).
 */
export function useCurrentUser() {
  const { username, impersonating } = useSession()
  const { data: users } = useUsers()
  const find = (u: string | null): IamUser | undefined =>
    u ? users?.find((x) => x.username === u) : undefined
  const effectiveName = impersonating ?? username
  const effective = find(effectiveName)
  const roles: Role[] = effective?.roles ?? []
  return {
    /** Real, signed-in username. */
    username,
    impersonating,
    effectiveName,
    real: find(username),
    effective,
    roles,
    hasRole: (role: Role) => roles.includes(role),
    isHO: roles.includes('HO'),
    loaded: !!users,
  }
}
