import { queryOptions } from '@tanstack/react-query'
import { toApiError } from '@/api/api-error'
import { httpClient } from '@/api/http-client'
import {
  endSession,
  readAccessToken,
  refreshSession,
  storeAccessToken,
  waitForRefresh,
} from '@/api/session-tokens'
import { QUERY_KEYS } from '@/common/constants'
import type { AccessTokenResponse } from '@/common/types'
import type { Credentials, PasswordChange, Profile } from '@/features/auth/auth.types'

/**
 * Reads the own profile.
 *
 * @returns The profile.
 */
async function fetchProfile(): Promise<Profile> {
  const response = await httpClient.get<Profile>('/auth/me')
  return response.data
}

/**
 * Finds out who is logged in. After a page load there is no access token yet, so the refresh
 * cookie is presented first. The request is never aborted: the server may already have rotated
 * the cookie.
 *
 * @returns The profile, or `null` if nobody is logged in.
 * @throws ApiError if the server cannot be asked.
 */
async function loadSession(): Promise<Profile | null> {
  try {
    if (!readAccessToken()) {
      await refreshSession()
    }
    return await fetchProfile()
  } catch (error) {
    if (toApiError(error).kind === 'unauthorized') {
      return null
    }
    throw error
  }
}

/** The session of this tab. It is loaded once and then changed by login and logout only. */
export const sessionQuery = queryOptions({
  queryKey: QUERY_KEYS.session,
  queryFn: loadSession,
  staleTime: Infinity,
  gcTime: Infinity,
})

/**
 * Logs in and remembers the access token; the refresh token arrives as a cookie.
 *
 * @param credentials - E-mail address and password.
 * @returns The profile of the user.
 * @throws ApiError if the credentials are refused.
 */
export async function requestLogin(credentials: Credentials): Promise<Profile> {
  const response = await httpClient.post<AccessTokenResponse>('/auth/login', credentials)
  storeAccessToken(response.data.accessToken)
  return fetchProfile()
}

/**
 * Logs out. The session of the browser ends whatever the server answers.
 *
 * @returns A promise that resolves once the session has ended.
 */
export async function requestLogout(): Promise<void> {
  await waitForRefresh()
  await httpClient.post('/auth/logout').catch(() => undefined)
  endSession('logged-out')
}

/**
 * Changes the own password. The server ends every session, so this one ends as well.
 *
 * @param passwordChange - Current and new password.
 * @returns A promise that resolves once the password is changed.
 * @throws ApiError if the current password is wrong or the new one is rejected.
 */
export async function changeOwnPassword(passwordChange: PasswordChange): Promise<void> {
  await httpClient.patch('/auth/password', passwordChange)
  endSession('password-changed')
}
