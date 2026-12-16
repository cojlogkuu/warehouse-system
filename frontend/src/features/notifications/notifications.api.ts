import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { NOTIFICATION_POLL_MS, QUERY_KEYS } from '@/common/constants'
import type {
  NotificationCount,
  NotificationStatus,
  StockNotification,
} from '@/features/notifications/notifications.types'

/**
 * Describes the query of the number of active alerts. It is asked for again at a fixed interval
 * while the tab is visible; a hidden tab sends nothing.
 *
 * @returns The query options.
 */
export function activeCountQuery() {
  return queryOptions({
    queryKey: [...QUERY_KEYS.notifications, 'active-count'],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<NotificationCount>('/notifications/active-count', {
        signal,
      })
      return response.data.count
    },
    refetchInterval: NOTIFICATION_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
}

/**
 * Describes the query of the alerts, newest first.
 *
 * @param status - Only alerts of this status; all if omitted.
 * @returns The query options.
 */
export function notificationListQuery(status?: NotificationStatus) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.notifications, 'list', status ?? 'all'],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<StockNotification[]>('/notifications', {
        params: { status },
        signal,
      })
      return response.data
    },
  })
}

/**
 * Acknowledges an alert: someone has seen it. It stays open until the stock is restored.
 *
 * @param notificationId - Identifier of the alert.
 * @returns The acknowledged alert.
 * @throws ApiError if the alert has been resolved meanwhile (409).
 */
export async function acknowledgeNotification(notificationId: string): Promise<StockNotification> {
  const response = await httpClient.patch<StockNotification>(
    `/notifications/${notificationId}/acknowledge`,
  )
  return response.data
}

/**
 * Reloads the alerts and their count.
 *
 * @param queryClient - Cache of server data.
 * @returns A promise that resolves once the shown data is fresh.
 */
export function refreshNotifications(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications })
}
