import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { formatQuantity } from '@/common/format'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { Panel } from '@/components/panel'
import { DASHBOARD_SECTION_SIZE, MORE_LINK_CLASSES } from '@/features/dashboard/dashboard.constants'
import { stockListQuery } from '@/features/stock/stock.api'

/**
 * Products at or below their minimum, for roles that see stock but not the alerts.
 *
 * @returns The panel.
 */
export function LowStockPanel() {
  const lowStock = useQuery(stockListQuery({ lowStock: true }))
  const levels = lowStock.data
  return (
    <Panel title="Products at or below the minimum">
      {!levels ? (
        lowStock.error ? (
          <ErrorState error={lowStock.error} onRetry={() => void lowStock.refetch()} />
        ) : (
          <LoadingState />
        )
      ) : levels.length === 0 ? (
        <EmptyState title="No product is low">Every product is above its minimum stock.</EmptyState>
      ) : (
        <ul>
          {levels.slice(0, DASHBOARD_SECTION_SIZE).map((level) => (
            <li
              key={level.productId}
              className="flex items-baseline gap-3 border-b py-2 last:border-b-0"
            >
              <Link
                to={`/products/${level.productId}`}
                className={`${MORE_LINK_CLASSES} min-w-0 flex-1 wrap-anywhere`}
              >
                {level.name}
              </Link>
              <span className="figure text-ink-muted text-xs whitespace-nowrap">
                {formatQuantity(level.quantity)} of {formatQuantity(level.minStockLevel)}{' '}
                {level.unit.code}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link to="/stock?low=true" className={`${MORE_LINK_CLASSES} mt-3 inline-block`}>
        Open the stock list
      </Link>
    </Panel>
  )
}
