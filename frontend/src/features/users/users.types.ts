import type { Role } from '@/common/types'

/** A user account as administrators see it. */
export interface User {
  id: string
  email: string
  fullName: string
  role: Role
  isActive: boolean
  createdAt: string
  updatedAt: string
}

/** Body of the request that creates a user. */
export interface NewUser {
  email: string
  fullName: string
  role: Role
  password: string
}

/** Body of the request that changes a user. */
export interface UserChanges {
  email?: string
  fullName?: string
  role?: Role
  isActive?: boolean
}

/** Query parameters of the user list. */
export interface UserFilter {
  search?: string | undefined
  role?: Role | undefined
  isActive?: boolean | undefined
}

/** The part of a user that a record carries with it. */
export interface UserSummary {
  id: string
  fullName: string
}
