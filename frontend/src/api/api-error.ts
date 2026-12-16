import { isAxiosError, type AxiosResponse } from 'axios'

/** What kind of failure a request met. */
export type ApiErrorKind =
  | 'network'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'unprocessable'
  | 'throttled'
  | 'server'
  | 'unknown'

/** Answers of the development server when it cannot reach the backend. */
const GATEWAY_STATUSES = [502, 503, 504]

const UNREACHABLE_MESSAGE = 'The server cannot be reached. Check the connection and try again.'
const SERVER_MESSAGE = 'The server could not complete the request. Try again later.'
const UNKNOWN_MESSAGE = 'Something went wrong. Please try again.'

/** Kinds whose message is the one the server sends. */
const KINDS_BY_STATUS = new Map<number, ApiErrorKind>([
  [400, 'validation'],
  [401, 'unauthorized'],
  [403, 'forbidden'],
  [404, 'not-found'],
  [409, 'conflict'],
  [422, 'unprocessable'],
  [429, 'throttled'],
])

/**
 * A failed request in the terms of the interface. `message` can be shown to the user as it is.
 */
export class ApiError extends Error {
  /** Kind of the failure. */
  readonly kind: ApiErrorKind
  /** Messages the server sent, one per problem. */
  readonly serverMessages: string[]

  /**
   * Creates the error.
   *
   * @param kind - Kind of the failure.
   * @param message - Text for the user.
   * @param serverMessages - Messages the server sent.
   */
  constructor(kind: ApiErrorKind, message: string, serverMessages: string[] = []) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.serverMessages = serverMessages
  }
}

/**
 * Reads the messages of an error body of the backend.
 *
 * @param body - Body of the response, of unknown shape.
 * @returns The messages; empty if there are none.
 */
function readServerMessages(body: unknown): string[] {
  if (typeof body !== 'object' || body === null || !('message' in body)) {
    return []
  }
  const messages: unknown[] = Array.isArray(body.message) ? body.message : [body.message]
  return messages.filter((message) => typeof message === 'string')
}

/**
 * Says how long a throttled client has to wait. The backend names the header after the limit
 * that was reached.
 *
 * @param response - The 429 response.
 * @returns The message.
 */
function describeThrottling(response: AxiosResponse): string {
  const headers = response.headers as Record<string, unknown>
  const waitSeconds = Number(headers['retry-after'] ?? headers['retry-after-address'])
  return waitSeconds > 0
    ? `Too many attempts. Try again in ${waitSeconds.toString()} s.`
    : 'Too many attempts. Try again later.'
}

/**
 * Chooses the text shown for a response.
 *
 * @param kind - Kind of the failure.
 * @param response - The error response.
 * @param serverMessages - Messages of its body.
 * @returns The text for the user.
 */
function describeResponse(
  kind: ApiErrorKind,
  response: AxiosResponse,
  serverMessages: string[],
): string {
  switch (kind) {
    case 'forbidden':
      return 'You do not have permission for this action.'
    case 'not-found':
      return 'This record no longer exists.'
    case 'throttled':
      return describeThrottling(response)
    case 'server':
      return SERVER_MESSAGE
    default:
      return serverMessages.length > 0 ? serverMessages.join('. ') : UNKNOWN_MESSAGE
  }
}

/**
 * Brings any failure of a request into the form of the interface.
 *
 * @param error - Whatever was thrown.
 * @returns The error of the interface.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }
  if (!isAxiosError(error)) {
    return new ApiError('unknown', UNKNOWN_MESSAGE)
  }
  const { response } = error
  if (!response || GATEWAY_STATUSES.includes(response.status)) {
    return new ApiError('network', UNREACHABLE_MESSAGE)
  }
  const kind: ApiErrorKind =
    KINDS_BY_STATUS.get(response.status) ?? (response.status >= 500 ? 'server' : 'unknown')
  const serverMessages = readServerMessages(response.data)
  return new ApiError(kind, describeResponse(kind, response, serverMessages), serverMessages)
}
