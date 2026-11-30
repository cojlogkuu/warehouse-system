import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { Unit, UnitPayload } from '@/features/units/units.types'

/**
 * Describes the query of all units of measure, ordered by name.
 *
 * @returns The query options.
 */
export function unitListQuery() {
  return queryOptions({
    queryKey: [...QUERY_KEYS.units, 'list'],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Unit[]>('/units', { signal })
      return response.data
    },
  })
}

/**
 * Creates a unit, or changes an existing one.
 *
 * @param payload - Values of the unit.
 * @param unitId - The unit to change; omitted for a new one.
 * @returns The saved unit.
 */
export async function saveUnit(payload: UnitPayload, unitId?: string): Promise<Unit> {
  const response = unitId
    ? await httpClient.patch<Unit>(`/units/${unitId}`, payload)
    : await httpClient.post<Unit>('/units', payload)
  return response.data
}

/**
 * Deletes an unused unit.
 *
 * @param unitId - Identifier of the unit.
 * @returns A promise that resolves once it is deleted.
 * @throws ApiError if products use the unit.
 */
export async function deleteUnit(unitId: string): Promise<void> {
  await httpClient.delete(`/units/${unitId}`)
}

/**
 * Reloads everything that shows units.
 *
 * @param queryClient - Cache of server data.
 * @returns A promise that resolves once the shown data is fresh.
 */
export async function refreshUnits(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.units }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products }),
  ])
}
