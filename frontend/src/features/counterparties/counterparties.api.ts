import { keepPreviousData, queryOptions, type QueryClient } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type {
  Counterparty,
  CounterpartyFilter,
  CounterpartyPayload,
} from '@/features/counterparties/counterparties.types'

/**
 * Describes the query of the counterparties that meet a filter, ordered by name. The previous
 * rows stay on screen while a new filter loads.
 *
 * @param filter - Type, search term and activity.
 * @returns The query options.
 */
export function counterpartyListQuery(filter: CounterpartyFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.counterparties, 'list', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Counterparty[]>('/counterparties', {
        params: filter,
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Creates a counterparty, or changes an existing one.
 *
 * @param payload - Values of the counterparty.
 * @param counterpartyId - The counterparty to change; omitted for a new one.
 * @returns The saved counterparty.
 */
export async function saveCounterparty(
  payload: CounterpartyPayload,
  counterpartyId?: string,
): Promise<Counterparty> {
  const response = counterpartyId
    ? await httpClient.patch<Counterparty>(`/counterparties/${counterpartyId}`, payload)
    : await httpClient.post<Counterparty>('/counterparties', payload)
  return response.data
}

/**
 * Deactivates a counterparty, or restores it. Counterparties are never deleted.
 *
 * @param counterpartyId - Identifier of the counterparty.
 * @param isActive - The wanted state.
 * @returns A promise that resolves once the state is stored.
 */
export async function setCounterpartyActive(
  counterpartyId: string,
  isActive: boolean,
): Promise<void> {
  if (isActive) {
    await httpClient.patch(`/counterparties/${counterpartyId}`, { isActive })
  } else {
    await httpClient.delete(`/counterparties/${counterpartyId}`)
  }
}

/**
 * Reloads everything that shows counterparties.
 *
 * @param queryClient - Cache of server data.
 * @returns A promise that resolves once the shown data is fresh.
 */
export async function refreshCounterparties(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.counterparties }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products }),
  ])
}
