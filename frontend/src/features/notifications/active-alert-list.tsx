import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { formatQuantity, formatTimestamp } from '@/common/format'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import {
  acknowledgeNotification,
  notificationListQuery,
  refreshNotifications,
} from '@/features/notifications/notifications.api'

/** Props of the list of active alerts. */
interface ActiveAlertListProps {
  /** Most alerts shown; the newest come first. */
  limit: number
  /** Runs when a link is followed, such as to close a panel. */
  onNavigate?: () => void
}

/**
 * The newest active low-stock alerts: product, quantity against the minimum and since when, with
 * a way to acknowledge each.
 *
 * @param props - Number of alerts and a navigation handler.
 * @returns The list with its states.
 */
export function ActiveAlertList({ limit, onNavigate }: ActiveAlertListProps) {
  const queryClient = useQueryClient()
  const alertList = useQuery(notificationListQuery('ACTIVE'))
  const acknowledgement = useMutation({
    mutationFn: acknowledgeNotification,
    onSettled: () => refreshNotifications(queryClient),
  })

  if (!alertList.data) {
    return alertList.error ? (
      <ErrorState error={alertList.error} onRetry={() => void alertList.refetch()} />
    ) : (
      <LoadingState label="Loading alerts" />
    )
  }
  if (alertList.data.length === 0) {
    return <EmptyState title="No open alerts">Every product is above its minimum stock.</EmptyState>
  }
  const shownAlerts = alertList.data.slice(0, limit)

  return (
    <div className="flex flex-col">
      {acknowledgement.error && (
        <p role="alert" className="text-critical px-1 pb-2 text-xs">
          {acknowledgement.error.message}
        </p>
      )}
      <ul>
        {shownAlerts.map((alert) => (
          <li key={alert.id} className="flex items-start gap-3 border-b py-2 last:border-b-0">
            <div className="min-w-0 flex-1">
              <Link
                to={`/products/${alert.product.id}`}
                onClick={onNavigate}
                className="text-accent font-medium wrap-anywhere underline-offset-4 hover:underline"
              >
                {alert.product.name}
              </Link>
              <p className="text-ink-muted text-xs">
                <span className="font-mono">{alert.product.sku}</span> ·{' '}
                <span className="figure">{formatQuantity(alert.quantityAtAlert)}</span> left,
                minimum <span className="figure">{formatQuantity(alert.minStockLevel)}</span> ·
                since {formatTimestamp(alert.createdAt)}
              </p>
            </div>
            <Button
              variant="link"
              aria-label={`Acknowledge the alert of ${alert.product.name}`}
              isBusy={acknowledgement.isPending && acknowledgement.variables === alert.id}
              onClick={() => {
                acknowledgement.mutate(alert.id)
              }}
            >
              Acknowledge
            </Button>
          </li>
        ))}
      </ul>
      {alertList.data.length > shownAlerts.length && (
        <p className="text-ink-muted pt-2 text-xs">
          {alertList.data.length - shownAlerts.length} more active alerts
        </p>
      )}
    </div>
  )
}
