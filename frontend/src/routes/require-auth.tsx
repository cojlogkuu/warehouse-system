import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/use-auth'
import { SessionRestoreScreen } from '@/routes/session-restore-screen'

/**
 * Lets only logged-in users reach the routes below it. Others are sent to the login and, unless
 * they left on purpose, back afterwards.
 *
 * @returns The child route, the login redirect or the restore screen.
 */
export function RequireAuth() {
  const { profile, endReason } = useAuth()
  const location = useLocation()
  if (profile === undefined) {
    return <SessionRestoreScreen />
  }
  if (profile === null) {
    const hasLeft = endReason === 'logged-out' || endReason === 'password-changed'
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: hasLeft ? null : `${location.pathname}${location.search}` }}
      />
    )
  }
  return <Outlet />
}
