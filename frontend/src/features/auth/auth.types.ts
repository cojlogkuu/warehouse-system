import type { Role } from '@/common/types'

/** Body of the login request. */
export interface Credentials {
  email: string
  password: string
}

/** The logged-in user, as `GET /auth/me` returns it. */
export interface Profile {
  id: string
  email: string
  fullName: string
  role: Role
}

/** Body of the request that changes the own password. */
export interface PasswordChange {
  currentPassword: string
  newPassword: string
}
