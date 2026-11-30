import { Outlet } from 'react-router'
import type { Capability } from '@/common/permissions'
import { useAuth } from '@/features/auth/use-auth'
import { ForbiddenPage } from '@/routes/forbidden-page'

/** Props of the capability guard. */
interface RequireCapabilityProps {
  /** What the user must be allowed to do. */
  capability: Capability
}

/**
 * Shows the routes below it only to users with a capability; others see the 403 page at the same
 * address. The server checks every request itself.
 *
 * @param props - The required capability.
 * @returns The child route or the 403 page.
 */
export function RequireCapability({ capability }: RequireCapabilityProps) {
  const { allows } = useAuth()
  return allows(capability) ? <Outlet /> : <ForbiddenPage />
}
