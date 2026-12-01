import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { DEFAULT_PAGE_SIZE, SEARCH_DELAY_MS, VALUATION_LABELS } from '@/common/constants'
import { formatCalendarDate, formatMoney, formatQuantity, todayCalendarDate } from '@/common/format'
import { placeFilterErrors } from '@/common/form-errors'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { pickOption, toPageNumber, toPageSize, useListParams } from '@/common/use-list-params'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { SelectField } from '@/components/select-field'
import { Tag } from '@/components/tag'
import { TextField } from '@/components/text-field'
import { ReportFilters } from '@/features/reports/report-filters'
import { valuationReportQuery } from '@/features/reports/reports.api'
import type { ValuationRow } from '@/features/reports/reports.types'
import type { ValuationMethod } from '@/features/settings/settings.types'

const METHODS: readonly ValuationMethod[] = ['FIFO', 'WEIGHTED_AVERAGE', 'LAST_PURCHASE_PRICE']

/** Messages of the API about each field of the report. */
const FIELD_PATTERNS = { date: /^date /, method: /^method / }

/**
 * Financial value of the stock at the end of a day by one of three costing methods. Without a
 * chosen method the server uses the default of the settings, and the page shows which one it was.
 *
 * @returns The page.
 */
export function ValuationPage() {
  const today = todayCalendarDate()
  const [listParams, changeListParams] = useListParams({
    date: today,
    method: '',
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
  const chosenMethod = METHODS.find((method) => method === listParams.method)
  const report = useQuery(
    valuationReportQuery({
      date: listParams.date || undefined,
      method: chosenMethod,
      search: searchTerm || undefined,
      categoryId: listParams.categoryId || undefined,
      page,
      pageSize,
      sortOrder,
    }),
  )
  const { fieldErrors, listError } = placeFilterErrors(report.error, FIELD_PATTERNS)

  const columns: TableColumn<ValuationRow>[] = [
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
    { header: 'Unit cost', isNumeric: true, renderCell: (row) => formatMoney(row.unitCost) },
    { header: 'Value', isNumeric: true, renderCell: (row) => formatMoney(row.totalValue) },
  ]

  return (
    <>
      <PageHeader
        title="Valuation"
        description="Value of the stock on hand at the end of a day, at cost."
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
        <SelectField
          label="Method"
          fieldClassName="w-72"
          value={chosenMethod ?? report.data?.method ?? ''}
          error={fieldErrors.method}
          onChange={(event) => {
            changeListParams({ method: event.target.value })
          }}
        >
          {/* Without a chosen method the server's answer names the default */}
          {(chosenMethod ?? !report.data) && <option value="">Default of the settings</option>}
          {METHODS.map((method) => (
            <option key={method} value={method}>
              {VALUATION_LABELS[method]}
              {!chosenMethod && method === report.data?.method ? ' (default)' : ''}
            </option>
          ))}
        </SelectField>
        <ReportFilters
          searchText={listParams.search}
          categoryId={listParams.categoryId}
          onFilterChange={changeListParams}
        />
      </FilterBar>
      {report.data && (
        <div className="bg-surface mb-4 flex flex-wrap items-baseline justify-between gap-4 rounded-md border px-5 py-3">
          <p className="text-ink-muted">
            Stock on hand at the end of {formatCalendarDate(report.data.date)}, valued by{' '}
            {VALUATION_LABELS[report.data.method]}
            {report.data.total > report.data.items.length && ', all pages'}
          </p>
          <p className="flex items-baseline gap-3">
            <span className="caption-label">Total value</span>
            <span className="figure text-title font-serif font-semibold">
              {formatMoney(report.data.totalValue)}
            </span>
          </p>
        </div>
      )}
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Valuation"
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
            <EmptyState title="Nothing to value">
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
