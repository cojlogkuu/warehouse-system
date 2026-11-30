import { createContext, use } from 'react'
import type { ApiError } from '@/api/api-error'
import type { SessionEndReason } from '@/api/session-tokens'
import type { Capability } from '@/common/permissions'
import type { Credentials, Profile } from '@/features/auth/auth.types'

/** The session as the components see it. */
export interface AuthState {
  /** The logged-in user; `null` without a session, `undefined` while that is unknown. */
  profile: Profile | null | undefined
  /** Why the session could not be restored. */
  restoreError: ApiError | null
  /** Why the last session of this tab ended. */
  endReason: SessionEndReason | null
  /** Logs in. */
  logIn: (credentials: Credentials) => Promise<void>
  /** Tries to restore the session again. */
  retryRestore: () => void
  /** Tells whether the user has a capability. */
  allows: (capability: Capability) => boolean
}

/** Gives the components below the auth provider the session. */
export const AuthContext = createContext<AuthState | null>(null)

/**
 * Gives access to the session.
 *
 * @returns The session and its actions.
 * @throws Error outside the auth provider.
 */
export function useAuth(): AuthState {
  const authState = use(AuthContext)
  if (!authState) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return authState
}
