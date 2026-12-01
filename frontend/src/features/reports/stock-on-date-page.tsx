import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { DEFAULT_PAGE_SIZE, SEARCH_DELAY_MS } from '@/common/constants'
import { formatCalendarDate, formatQuantity, todayCalendarDate } from '@/common/format'
import { placeFilterErrors } from '@/common/form-errors'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { pickOption, toPageNumber, toPageSize, useListParams } from '@/common/use-list-params'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { Tag } from '@/components/tag'
import { TextField } from '@/components/text-field'
import { ReportFilters } from '@/features/reports/report-filters'
import { stockOnDateQuery } from '@/features/reports/reports.api'
import type { StockOnDateRow } from '@/features/reports/reports.types'

/** Messages of the API about the date. */
const DATE_PATTERNS = { date: /^date / }

/**
 * Stock of every product at the end of a chosen day, replayed from the ledger. Products without
 * any movement up to that day are not listed.
 *
 * @returns The page.
 */
export function StockOnDatePage() {
  const today = todayCalendarDate()
  const [listParams, changeListParams] = useListParams({
    date: today,
    search: '',
    categoryId: '',
    sortOrder: 'asc',
    page: '1',
    pageSize: DEFAULT_PAGE_SIZE.toString(),
  })
  const searchTerm = useDebouncedValue(listParams.search, SEARCH_DELAY_MS).trim()
  const sortOrder = pickOption(listParams.sortOrder, ['asc', 'desc'], 'asc')
  const page = toPageNumber(listParams.page)
  const pageSize = toPageSize(listParams.pageSize)
  const report = useQuery(
    stockOnDateQuery({
      date: listParams.date || undefined,
      search: searchTerm || undefined,
      categoryId: listParams.categoryId || undefined,
      page,
      pageSize,
      sortOrder,
    }),
  )
  const { fieldErrors, listError } = placeFilterErrors(report.error, DATE_PATTERNS)

  const columns: TableColumn<StockOnDateRow>[] = [
    {
      header: 'SKU',
      className: 'font-mono whitespace-nowrap',
      renderCell: (row) => row.product.sku,
    },
    {
      header: 'Product',
      sortKey: 'name',
      className: 'min-w-56 wrap-anywhere',
      renderCell: (row) => (
        <>
          <Link
            to={`/products/${row.product.productId}`}
            className="text-accent underline-offset-4 hover:underline"
          >
            {row.product.name}
          </Link>
          {!row.product.isActive && (
            <>
              {' '}
              <Tag tone="critical">Inactive</Tag>
            </>
          )}
        </>
      ),
    },
    {
      header: 'Category',
      className: 'min-w-36 wrap-anywhere',
      renderCell: (row) => row.product.categoryName,
    },
    {
      header: 'Quantity',
      isNumeric: true,
      renderCell: (row) => (
        <>
          {formatQuantity(row.quantity)}{' '}
          <span className="text-ink-muted">{row.product.unitCode}</span>
        </>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Stock on a date"
        description={
          report.data
            ? `Quantities at the end of ${formatCalendarDate(report.data.date)}, from the posted movements.`
            : 'Quantities at the end of a day, from the posted movements.'
        }
      />
      <FilterBar>
        <TextField
          label="Date"
          type="date"
          fieldClassName="w-40"
          max={today}
          value={listParams.date}
          error={fieldErrors.date}
          onChange={(event) => {
            changeListParams({ date: event.target.value })
          }}
        />
        <ReportFilters
          searchText={listParams.search}
          categoryId={listParams.categoryId}
          onFilterChange={changeListParams}
        />
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Stock on a date"
          columns={columns}
          rows={report.data?.items}
          rowKey={(row) => row.product.productId}
          loadError={listError}
          onRetry={() => void report.refetch()}
          isStale={report.isPlaceholderData}
          sorting={{
            sortBy: 'name',
            sortOrder,
            onSortChange: (_sortBy, nextOrder) => {
              changeListParams({ sortOrder: nextOrder })
            },
          }}
          emptyState={
            <EmptyState title="No stock to show">
              No product matching the filters had a movement up to this date.
            </EmptyState>
          }
        />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={report.data?.total ?? 0}
          onPageChange={(nextPage) => {
            changeListParams({ page: nextPage.toString() })
          }}
          onPageSizeChange={(nextSize) => {
            changeListParams({ pageSize: nextSize.toString() })
          }}
        />
      </div>
    </>
  )
}
