import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { NOTIFICATION_STATUS_LABELS } from '@/common/constants'
import { formatQuantity, formatTimestamp } from '@/common/format'
import { useListParams } from '@/common/use-list-params'
import { Button } from '@/components/button'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { FormError } from '@/components/form-error'
import { PageHeader } from '@/components/page-header'
import { SelectField } from '@/components/select-field'
import { NotificationStatusTag } from '@/features/notifications/notification-status-tag'
import {
  acknowledgeNotification,
  notificationListQuery,
  refreshNotifications,
} from '@/features/notifications/notifications.api'
import type {
  NotificationStatus,
  StockNotification,
} from '@/features/notifications/notifications.types'

const STATUSES: readonly NotificationStatus[] = ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED']

const DEFAULT_PARAMS = { status: 'ACTIVE' }

/**
 * Low-stock alerts by status, newest first. An active alert can be acknowledged; it is resolved by
 * itself when the stock rises above the minimum.
 *
 * @returns The page.
 */
export function NotificationsPage() {
  const queryClient = useQueryClient()
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const status = STATUSES.find((knownStatus) => knownStatus === listParams.status)
  const alertList = useQuery(notificationListQuery(status))
  const acknowledgement = useMutation({
    mutationFn: acknowledgeNotification,
    onSettled: () => refreshNotifications(queryClient),
  })

  const columns: TableColumn<StockNotification>[] = [
    {
      header: 'Raised',
      className: 'whitespace-nowrap',
      renderCell: (alert) => formatTimestamp(alert.createdAt),
    },
    {
      header: 'Product',
      className: 'min-w-56 wrap-anywhere',
      renderCell: (alert) => (
        <>
          <Link
            to={`/products/${alert.product.id}`}
            className="text-accent font-medium underline-offset-4 hover:underline"
          >
            {alert.product.name}
          </Link>
          <span className="text-ink-muted block font-mono text-xs">{alert.product.sku}</span>
        </>
      ),
    },
    {
      header: 'Quantity then',
      isNumeric: true,
      renderCell: (alert) => formatQuantity(alert.quantityAtAlert),
    },
    {
      header: 'Minimum',
      isNumeric: true,
      renderCell: (alert) => formatQuantity(alert.minStockLevel),
    },
    { header: 'Status', renderCell: (alert) => <NotificationStatusTag status={alert.status} /> },
    {
      header: 'Acknowledged',
      className: 'min-w-40',
      renderCell: (alert) =>
        alert.acknowledgedAt ? (
          <>
            {formatTimestamp(alert.acknowledgedAt)}
            {alert.acknowledgedBy && (
              <span className="text-ink-muted block text-xs">{alert.acknowledgedBy.fullName}</span>
            )}
          </>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    {
      header: 'Resolved',
      className: 'whitespace-nowrap',
      renderCell: (alert) =>
        alert.resolvedAt ? (
          formatTimestamp(alert.resolvedAt)
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    {
      header: 'Actions',
      isActions: true,
      renderCell: (alert) =>
        alert.status === 'ACTIVE' && (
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
        ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Products that fell to or below their minimum stock. An alert resolves itself once stock is above the minimum again."
      />
      <FilterBar>
        <SelectField
          label="Status"
          fieldClassName="w-40"
          value={status ?? ''}
          onChange={(event) => {
            changeListParams({ status: event.target.value })
          }}
        >
          {STATUSES.map((knownStatus) => (
            <option key={knownStatus} value={knownStatus}>
              {NOTIFICATION_STATUS_LABELS[knownStatus]}
            </option>
          ))}
          <option value="">All</option>
        </SelectField>
      </FilterBar>
      {acknowledgement.error && (
        <div className="mb-3">
          <FormError message={acknowledgement.error.message} />
        </div>
      )}
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Notifications"
          columns={columns}
          rows={alertList.data}
          rowKey={(alert) => alert.id}
          loadError={alertList.error}
          onRetry={() => void alertList.refetch()}
          emptyState={
            <EmptyState title="No notifications">
              {status === 'ACTIVE'
                ? 'No product is at or below its minimum stock right now.'
                : 'There are no alerts with this status.'}
            </EmptyState>
          }
        />
        {alertList.data && alertList.data.length > 0 && (
          <p className="text-ink-muted pt-3">{alertList.data.length} alerts</p>
        )}
      </div>
    </>
  )
}
