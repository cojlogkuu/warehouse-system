import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { DOCUMENT_TYPE_LABELS } from '@/common/constants'
import { formatMoney, formatSignedQuantity, formatTimestamp, joinClassNames } from '@/common/format'
import type { SortOrder } from '@/common/types'
import { DataTable, type TableColumn } from '@/components/data-table'
import { Tag } from '@/components/tag'
import type { StockMovement } from '@/features/stock/stock.types'

/** Classes of a link inside a table cell. */
const LINK_CLASS_NAME = 'text-accent underline-offset-4 hover:underline'

/** Props of the movement table. */
interface MovementTableProps {
  /** Accessible name of the table. */
  label: string
  /** Movements, or `undefined` while they are unknown. */
  movements: StockMovement[] | undefined
  /** Why the movements could not be loaded. */
  loadError: Error | null
  /** Loads them again. */
  onRetry: () => void
  /** Whether the shown rows are about to be replaced. */
  isStale: boolean
  /** Shown when there are no movements. */
  emptyState: ReactNode
  /** Direction of the time order and its change handler. */
  sortOrder: SortOrder
  /** Asks for the other direction. */
  onSortOrderChange: (sortOrder: SortOrder) => void
  /** Whether the product column is shown; off where all rows have the same product. */
  isProductShown?: boolean
  /** Whether the document column is shown; off where all rows have the same document. */
  isDocumentShown?: boolean
}

/**
 * Entries of the ledger: when, which document, which product, how much in or out. Quantities
 * carry their sign; a reversal of a cancelled document is marked.
 *
 * @param props - Movements, their state and the shown columns.
 * @returns The table.
 */
export function MovementTable({
  label,
  movements,
  loadError,
  onRetry,
  isStale,
  emptyState,
  sortOrder,
  onSortOrderChange,
  isProductShown = true,
  isDocumentShown = true,
}: MovementTableProps) {
  const columns: TableColumn<StockMovement>[] = [
    {
      header: 'Occurred',
      sortKey: 'occurredAt',
      className: 'whitespace-nowrap',
      renderCell: (movement) => formatTimestamp(movement.occurredAt),
    },
  ]
  if (isDocumentShown) {
    columns.push({
      header: 'Document',
      className: 'whitespace-nowrap',
      renderCell: (movement) => (
        <>
          <Link to={`/documents/${movement.document.id}`} className={LINK_CLASS_NAME}>
            <span className="font-mono">{movement.document.number}</span>
          </Link>
          <span className="text-ink-muted block text-xs">
            {DOCUMENT_TYPE_LABELS[movement.document.type]}
          </span>
        </>
      ),
    })
  }
  if (isProductShown) {
    columns.push({
      header: 'Product',
      className: 'min-w-56 wrap-anywhere',
      renderCell: (movement) => (
        <>
          <Link to={`/products/${movement.product.id}`} className={LINK_CLASS_NAME}>
            {movement.product.name}
          </Link>
          <span className="text-ink-muted block font-mono text-xs">{movement.product.sku}</span>
        </>
      ),
    })
  }
  columns.push(
    {
      header: 'Type',
      className: 'whitespace-nowrap',
      renderCell: (movement) => (
        <span className="flex flex-wrap gap-1">
          <Tag>{DOCUMENT_TYPE_LABELS[movement.type]}</Tag>
          {movement.reversalOfId && <Tag tone="critical">Reversal</Tag>}
        </span>
      ),
    },
    {
      header: 'Quantity',
      isNumeric: true,
      renderCell: (movement) => (
        <span
          className={joinClassNames(
            movement.quantityDelta.startsWith('-') ? 'text-critical' : 'text-positive',
          )}
        >
          {formatSignedQuantity(movement.quantityDelta)}
        </span>
      ),
    },
    {
      header: 'Unit cost',
      isNumeric: true,
      renderCell: (movement) => (movement.unitCost ? formatMoney(movement.unitCost) : '—'),
    },
  )

  return (
    <DataTable
      label={label}
      columns={columns}
      rows={movements}
      rowKey={(movement) => movement.id}
      loadError={loadError}
      onRetry={onRetry}
      isStale={isStale}
      emptyState={emptyState}
      sorting={{
        sortBy: 'occurredAt',
        sortOrder,
        onSortChange: (_sortBy, nextOrder) => {
          onSortOrderChange(nextOrder)
        },
      }}
    />
  )
}
