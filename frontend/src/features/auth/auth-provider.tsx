import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { toApiError } from '@/api/api-error'
import { onSessionEnd, type SessionEndReason } from '@/api/session-tokens'
import { QUERY_KEYS } from '@/common/constants'
import { hasCapability, type Capability } from '@/common/permissions'
import { requestLogin, sessionQuery } from '@/features/auth/auth.api'
import type { Credentials } from '@/features/auth/auth.types'
import { AuthContext } from '@/features/auth/use-auth'

/** Props of the auth provider. */
interface AuthProviderProps {
  /** The application. */
  children: ReactNode
}

/**
 * Restores the session after a page load, keeps track of who is logged in and forgets all server
 * data when a session ends.
 *
 * @param props - The content that needs the session.
 * @returns The content with the session context.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const session = useQuery(sessionQuery)
  const [endReason, setEndReason] = useState<SessionEndReason | null>(null)

  useEffect(
    () =>
      onSessionEnd((reason) => {
        setEndReason(reason)
        queryClient.setQueryData(sessionQuery.queryKey, null)
      }),
    [queryClient],
  )

  // Nothing loaded for one user may be shown to the next one. This runs once the pages are gone,
  // so none of them asks for the removed data again
  const isLoggedOut = session.data === null
  useEffect(() => {
    if (isLoggedOut) {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== QUERY_KEYS.session[0],
      })
    }
  }, [isLoggedOut, queryClient])

  /**
   * Logs in and shows the application.
   *
   * @param credentials - E-mail address and password.
   * @returns A promise that resolves once the user is logged in.
   * @throws ApiError if the login is refused.
   */
  async function logIn(credentials: Credentials): Promise<void> {
    const profile = await requestLogin(credentials)
    queryClient.setQueryData(sessionQuery.queryKey, profile)
    setEndReason(null)
  }

  const profile = session.data

  return (
    <AuthContext
      value={{
        profile,
        restoreError: profile === undefined && session.error ? toApiError(session.error) : null,
        endReason,
        logIn,
        retryRestore: () => {
          void session.refetch()
        },
        allows: (capability: Capability) =>
          profile ? hasCapability(profile.role, capability) : false,
      }}
    >
      {children}
    </AuthContext>
  )
}
