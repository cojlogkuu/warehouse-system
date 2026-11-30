import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { NewUser, User, UserChanges, UserFilter } from '@/features/users/users.types'

/**
 * Describes the query of the users that meet a filter.
 *
 * @param filter - Search term, role and activity.
 * @returns The query options.
 */
export function userListQuery(filter: UserFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.users, 'list', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<User[]>('/users', { params: filter, signal })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Creates a user.
 *
 * @param newUser - Data of the account.
 * @returns The created user.
 * @throws ApiError if the e-mail address is taken.
 */
export async function createUser(newUser: NewUser): Promise<User> {
  const response = await httpClient.post<User>('/users', newUser)
  return response.data
}

/**
 * Changes a user.
 *
 * @param userId - Identifier of the user.
 * @param userChanges - Values to change.
 * @returns The changed user.
 * @throws ApiError if the change would leave no active administrator.
 */
export async function updateUser(userId: string, userChanges: UserChanges): Promise<User> {
  const response = await httpClient.patch<User>(`/users/${userId}`, userChanges)
  return response.data
}

/**
 * Sets a new password for a user; all sessions of the user end.
 *
 * @param userId - Identifier of the user.
 * @param password - The new password.
 * @returns A promise that resolves once it is stored.
 */
export async function resetPassword(userId: string, password: string): Promise<void> {
  await httpClient.patch(`/users/${userId}/password`, { password })
}
