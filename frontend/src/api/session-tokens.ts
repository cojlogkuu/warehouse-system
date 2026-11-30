import axios from 'axios'
import { toApiError } from '@/api/api-error'
import { API_BASE_URL } from '@/common/constants'
import type { AccessTokenResponse } from '@/common/types'

/** Why a session ended; the login page explains it. */
export type SessionEndReason = 'expired' | 'logged-out' | 'password-changed'

/** Called when the session of this browser tab ends. */
type SessionEndListener = (reason: SessionEndReason) => void

/**
 * A client without interceptors: a refresh must never trigger another refresh. The request is
 * kept alive, so that the browser stores the rotated cookie even if the page is left or reloaded
 * meanwhile; losing it would count as reuse next time and end every session.
 */
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  adapter: 'fetch',
  fetchOptions: { keepalive: true },
})
/** Tells the other tabs that the shared session has ended. */
const sessionChannel = new BroadcastChannel('warehouse-session')
const endListeners = new Set<SessionEndListener>()

/** Kept in memory only, so that no script can read it later from storage. */
let accessToken: string | null = null
let pendingRefresh: Promise<void> | null = null

/**
 * Returns the access token of this tab.
 *
 * @returns The token, or `null` without a session.
 */
export function readAccessToken(): string | null {
  return accessToken
}

/**
 * Remembers the access token of a new session.
 *
 * @param newToken - Token of the login answer.
 */
export function storeAccessToken(newToken: string): void {
  accessToken = newToken
}

/**
 * Presents the refresh cookie and remembers the new access token.
 *
 * @returns A promise that resolves once the token is stored.
 * @throws ApiError if the server refuses or cannot be reached.
 */
async function requestNewToken(): Promise<void> {
  try {
    const response = await refreshClient.post<AccessTokenResponse>('/auth/refresh')
    accessToken = response.data.accessToken
  } catch (error) {
    throw toApiError(error)
  }
}

/**
 * Runs a task while no other tab runs it. Two tabs presenting the same refresh cookie would
 * count as reuse and end every session.
 *
 * @param task - Work to run exclusively.
 * @returns A promise of the task.
 */
function runExclusively(task: () => Promise<void>): Promise<void> {
  // Web locks exist in secure contexts only; localhost is one
  if (!('locks' in navigator)) {
    return task()
  }
  return navigator.locks.request('auth-refresh', task)
}

/**
 * Renews the access token. Every caller that arrives while a refresh is running waits for that
 * same refresh.
 *
 * @returns A promise that resolves once a new token is stored.
 * @throws ApiError if the server refuses or cannot be reached.
 */
export function refreshSession(): Promise<void> {
  pendingRefresh ??= runExclusively(requestNewToken).finally(() => {
    pendingRefresh = null
  })
  return pendingRefresh
}

/**
 * Waits until no refresh is running, whatever its outcome.
 *
 * @returns A promise that always resolves.
 */
export async function waitForRefresh(): Promise<void> {
  await pendingRefresh?.catch(() => undefined)
}

/**
 * Drops the token of this tab and tells the listeners why.
 *
 * @param reason - Why the session ended.
 * @returns Whether there was a session to end.
 */
function dropSession(reason: SessionEndReason): boolean {
  if (accessToken === null) {
    return false
  }
  accessToken = null
  for (const listener of endListeners) {
    listener(reason)
  }
  return true
}

/**
 * Ends the session in every tab. Repeating it changes nothing.
 *
 * @param reason - Why the session ended.
 */
export function endSession(reason: SessionEndReason): void {
  if (dropSession(reason)) {
    sessionChannel.postMessage('ended')
  }
}

/**
 * Registers a listener for the end of the session.
 *
 * @param listener - Called with the reason.
 * @returns A function that removes the listener.
 */
export function onSessionEnd(listener: SessionEndListener): () => void {
  endListeners.add(listener)
  return () => {
    endListeners.delete(listener)
  }
}

sessionChannel.addEventListener('message', () => {
  dropSession('expired')
})
