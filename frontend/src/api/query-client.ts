import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toApiError } from '@/api/api-error'

/** Time a loaded answer counts as fresh. */
const STALE_TIME_MS = 30_000

/**
 * Creates the cache of server data. Only failures that can pass by themselves are tried again.
 *
 * @param onForbidden - Called when the server refuses a request for lack of permission.
 * @returns The query client.
 */
export function createQueryClient(onForbidden: () => void): QueryClient {
  /**
   * Notices a refusal of any query or mutation.
   *
   * @param error - Error of the request.
   */
  function reviewFailure(error: unknown): void {
    if (toApiError(error).kind === 'forbidden') {
      onForbidden()
    }
  }
  return new QueryClient({
    queryCache: new QueryCache({ onError: reviewFailure }),
    mutationCache: new MutationCache({ onError: reviewFailure }),
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: (failureCount, error) =>
          failureCount < 1 && ['network', 'server'].includes(toApiError(error).kind),
      },
    },
  })
}
