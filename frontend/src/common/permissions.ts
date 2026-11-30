import { ROLES } from '@/common/constants'
import type { Role } from '@/common/types'

/**
 * The permission matrix of the backend: which roles have which capability. It only decides what
 * the interface offers; the server checks every request itself.
 */
const CAPABILITY_ROLES = {
  manageUsers: ['ADMIN'],
  manageSettings: ['ADMIN'],
  manageUnits: ['ADMIN'],
  manageCategories: ['ADMIN', 'MANAGER'],
  manageProducts: ['ADMIN', 'MANAGER'],
  manageCounterparties: ['ADMIN', 'MANAGER'],
  viewCatalog: ROLES,
  editDrafts: ['ADMIN', 'MANAGER', 'STOREKEEPER'],
  postDocuments: ['ADMIN', 'MANAGER'],
  viewDocuments: ROLES,
  viewStock: ROLES,
  handleNotifications: ['ADMIN', 'MANAGER', 'STOREKEEPER'],
  viewStockReports: ROLES,
  viewValuation: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
} as const satisfies Record<string, readonly Role[]>

/** Something a user may or may not do. */
export type Capability = keyof typeof CAPABILITY_ROLES

/**
 * Tells whether a role has a capability.
 *
 * @param role - Role of the user.
 * @param capability - What the user wants to do.
 * @returns Whether the role may do it.
 */
export function hasCapability(role: Role, capability: Capability): boolean {
  const allowedRoles: readonly Role[] = CAPABILITY_ROLES[capability]
  return allowedRoles.includes(role)
}
