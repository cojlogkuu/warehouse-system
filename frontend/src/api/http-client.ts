import axios, {
  isAxiosError,
  isCancel,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { toApiError } from '@/api/api-error'
import { endSession, readAccessToken, refreshSession } from '@/api/session-tokens'
import { API_BASE_URL } from '@/common/constants'

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    /** Set on a request that is sent again after a refresh, so that it is repeated only once. */
    isRepeated?: boolean
  }
}

/** Routes whose 401 does not mean that the access token has expired. */
const UNREPEATABLE_URLS = ['/auth/login', '/auth/refresh']

/**
 * Client of the API. It sends the access token, renews it once after a 401 and throws every
 * failure as an `ApiError`.
 */
export const httpClient = axios.create({ baseURL: API_BASE_URL })

/**
 * Tells whether a failed request is worth repeating with a new token.
 *
 * @param requestConfig - The failed request.
 * @returns Whether a session exists and the request has not been repeated yet.
 */
function canRepeat(requestConfig: InternalAxiosRequestConfig): boolean {
  return (
    !requestConfig.isRepeated &&
    !UNREPEATABLE_URLS.includes(requestConfig.url ?? '') &&
    readAccessToken() !== null
  )
}

/**
 * Renews the token after a 401; a refused refresh ends the session.
 *
 * @returns A promise that resolves once a new token is stored.
 * @throws ApiError if there is no new token.
 */
async function renewOrEnd(): Promise<void> {
  try {
    await refreshSession()
  } catch (error) {
    if (toApiError(error).kind === 'unauthorized') {
      endSession('expired')
    }
    throw error
  }
}

httpClient.interceptors.request.use((requestConfig) => {
  const accessToken = readAccessToken()
  if (accessToken) {
    requestConfig.headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return requestConfig
})

/**
 * Turns the JSON error body of a file download back into data. A request with
 * `responseType: 'blob'` receives every body as a `Blob`, so the server's message would be lost.
 *
 * @param error - The failed request; its body is replaced in place.
 * @returns A promise that resolves once the body is readable.
 */
async function readBlobBody(error: AxiosError): Promise<void> {
  const { response } = error
  if (!(response?.data instanceof Blob) || !response.data.type.includes('json')) {
    return
  }
  try {
    response.data = JSON.parse(await response.data.text()) as unknown
  } catch {
    // An unreadable body leaves the general message of the status
    response.data = null
  }
}

httpClient.interceptors.response.use(undefined, async (error: unknown) => {
  // A request the application gave up itself is not a failure of the server
  if (isCancel(error)) {
    throw error
  }
  if (isAxiosError(error)) {
    await readBlobBody(error)
  }
  if (
    !isAxiosError(error) ||
    error.response?.status !== 401 ||
    !error.config ||
    !canRepeat(error.config)
  ) {
    throw toApiError(error)
  }
  const requestConfig = error.config
  // A refresh may have finished while this request was on its way; then its token is just old
  const sentHeader = requestConfig.headers.get('Authorization')
  if (sentHeader === `Bearer ${readAccessToken() ?? ''}`) {
    await renewOrEnd()
  }
  requestConfig.isRepeated = true
  return httpClient(requestConfig)
})
