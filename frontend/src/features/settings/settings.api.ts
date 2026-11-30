import { queryOptions } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { Settings, SettingsPayload } from '@/features/settings/settings.types'

/**
 * Describes the query of the system settings.
 *
 * @returns The query options.
 */
export function settingsQuery() {
  return queryOptions({
    queryKey: QUERY_KEYS.settings,
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Settings>('/settings', { signal })
      return response.data
    },
  })
}

/**
 * Changes the system settings.
 *
 * @param payload - The values to store.
 * @returns The stored settings.
 */
export async function saveSettings(payload: Partial<SettingsPayload>): Promise<Settings> {
  const response = await httpClient.patch<Settings>('/settings', payload)
  return response.data
}
