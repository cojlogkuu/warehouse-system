import { Fragment, type ReactNode } from 'react'
import { joinClassNames } from '@/common/format'
import type { SortOrder } from '@/common/types'
import { ErrorState } from '@/components/error-state'
import { FormError } from '@/components/form-error'
import { Icon } from '@/components/icon'
import { LoadingState } from '@/components/loading-state'

/** One column of a table. */
export interface TableColumn<Row> {
  /** Caption of the column. */
  header: string
  /** Content of a cell. */
  renderCell: (row: Row) => ReactNode
  /** Field the server sorts by, if the column is sortable. */
  sortKey?: string
  /** Whether the column holds numbers, aligned to the right. */
  isNumeric?: boolean
  /**
   * Whether the column holds the actions of a row. Its caption is only read by screen readers,
   * and it stays in view at the right edge when a narrow table scrolls sideways.
   */
  isActions?: boolean
  /** Classes of the cells, such as a width. */
  className?: string
}

/** Order of a table that the server sorts. */
export interface TableSorting {
  /** Field the rows are sorted by. */
  sortBy: string
  /** Direction. */
  sortOrder: SortOrder
  /** Asks for another order. */
  onSortChange: (sortBy: string, sortOrder: SortOrder) => void
}

/** Props of a table. */
interface DataTableProps<Row> {
  /** Accessible name of the table. */
  label: string
  /** Columns from left to right. */
  columns: TableColumn<Row>[]
  /** Records, or `undefined` while they are unknown. */
  rows: Row[] | undefined
  /** Stable identifier of a record. */
  rowKey: (row: Row) => string
  /** Why the records could not be loaded. */
  loadError: Error | null
  /** Loads the records again. */
  onRetry: () => void
  /** Shown when there are no records. */
  emptyState: ReactNode
  /** Order of the rows, if they can be sorted. */
  sorting?: TableSorting
  /** Whether the shown rows are about to be replaced. */
  isStale?: boolean
  /** Content shown in a full-width row below a record, or `null` while it is collapsed. */
  renderExpansion?: (row: Row) => ReactNode
}

/**
 * A dense ruled table with a header that stays in view. It also shows the loading, empty and
 * failure states of its records.
 *
 * @param props - Columns, records and their state.
 * @returns The table in its own scrolling frame.
 */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  loadError,
  onRetry,
  emptyState,
  sorting,
  isStale,
  renderExpansion,
}: DataTableProps<Row>) {
  const frameClassName = 'bg-surface rounded-md border'
  if (!rows) {
    return (
      <div className={frameClassName}>
        {loadError ? <ErrorState error={loadError} onRetry={onRetry} /> : <LoadingState />}
      </div>
    )
  }
  return (
    <>
      {loadError && (
        <div className="mb-3">
          <FormError message={loadError.message} />
        </div>
      )}
      {rows.length === 0 ? (
        <div className={frameClassName}>{emptyState}</div>
      ) : (
        <div className={joinClassNames(frameClassName, 'min-h-0 overflow-auto')}>
          <table
            aria-label={label}
            aria-busy={isStale}
            className={joinClassNames(
              'text-table w-full border-separate border-spacing-0 text-left',
              isStale && 'opacity-60',
            )}
          >
            <thead>
              <tr>
                {columns.map((column) => {
                  const isSorted =
                    column.sortKey !== undefined && column.sortKey === sorting?.sortBy
                  const nextOrder = isSorted && sorting.sortOrder === 'asc' ? 'desc' : 'asc'
                  return (
                    <th
                      key={column.header}
                      scope="col"
                      aria-sort={
                        isSorted
                          ? sorting.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                      className={joinClassNames(
                        'bg-surface-sunken border-line-strong caption-label sticky top-0 z-10 border-b px-3 py-2 whitespace-nowrap',
                        column.isNumeric && 'text-right',
                        column.isActions && 'right-0 z-20',
                      )}
                    >
                      {column.sortKey && sorting ? (
                        <button
                          type="button"
                          className="hover:text-ink inline-flex items-center gap-1 uppercase"
                          onClick={() => {
                            sorting.onSortChange(column.sortKey ?? '', nextOrder)
                          }}
                        >
                          {column.header}
                          <span className={joinClassNames(!isSorted && 'invisible')}>
                            <Icon
                              name={
                                isSorted && sorting.sortOrder === 'desc'
                                  ? 'descending'
                                  : 'ascending'
                              }
                            />
                          </span>
                        </button>
                      ) : (
                        <span className={joinClassNames(column.isActions && 'sr-only')}>
                          {column.header}
                        </span>
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const expansion = renderExpansion?.(row)
                return (
                  <Fragment key={rowKey(row)}>
                    <tr className="group hover:bg-surface-sunken [&:last-child>td]:border-b-0">
                      {columns.map((column) => (
                        <td
                          key={column.header}
                          className={joinClassNames(
                            'border-b px-3 py-2 align-top',
                            column.isNumeric && 'figure',
                            column.isActions &&
                              'bg-surface group-hover:bg-surface-sunken sticky right-0 w-px border-l whitespace-nowrap xl:border-l-0',
                            column.className,
                          )}
                        >
                          {column.renderCell(row)}
                        </td>
                      ))}
                    </tr>
                    {expansion && (
                      <tr className="[&:last-child>td]:border-b-0">
                        <td colSpan={columns.length} className="bg-paper border-b px-3 py-3">
                          {expansion}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
