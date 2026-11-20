import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Who uses the console. The backend has no login: every request carries the signed-in user in
 * X-User and, while impersonating, the target in X-Impersonate (see lib/api/client.ts). IAM decides
 * what the effective user may see and do (HO, FA or CLIENT).
 */
type SessionState = {
  /** The real, signed-in user picked in the user switcher. */
  username: string
  /** User the signed-in user acts as, or null. */
  impersonating: string | null
  signIn: (username: string) => void
  impersonate: (target: string) => void
  stopImpersonating: () => void
}

export const DEFAULT_USER = 'ho-helen'

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      username: DEFAULT_USER,
      impersonating: null,
      // Changing the signed-in user always ends an impersonation.
      signIn: (username) => set({ username, impersonating: null }),
      impersonate: (target) => set({ impersonating: target }),
      stopImpersonating: () => set({ impersonating: null }),
    }),
    { name: 'palm-session' }
  )
)

/** Impersonated user if any, else the signed-in user: the one the backend checks roles for. */
export const effectiveUsername = (s: Pick<SessionState, 'username' | 'impersonating'> = useSession.getState()) =>
  s.impersonating ?? s.username

/** Effective username for components; re-renders when the session changes. */
export const useEffectiveUsername = () => useSession((s) => s.impersonating ?? s.username)
