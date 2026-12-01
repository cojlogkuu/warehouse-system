import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { DEFAULT_PAGE_SIZE, SEARCH_DELAY_MS } from '@/common/constants'
import {
  formatCalendarDate,
  formatQuantity,
  monthStartDate,
  todayCalendarDate,
} from '@/common/format'
import { placeFilterErrors } from '@/common/form-errors'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { pickOption, toPageNumber, toPageSize, useListParams } from '@/common/use-list-params'
import { Button } from '@/components/button'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { SelectField } from '@/components/select-field'
import { TextField } from '@/components/text-field'
import { ClosingSparkline } from '@/features/reports/closing-sparkline'
import { DynamicsPeriods } from '@/features/reports/dynamics-periods'
import { ReportFilters } from '@/features/reports/report-filters'
import { dynamicsReportQuery } from '@/features/reports/reports.api'
import type { DynamicsRow, ReportGranularity } from '@/features/reports/reports.types'

const GRANULARITIES: readonly ReportGranularity[] = ['DAY', 'WEEK', 'MONTH']

/** Names of the period lengths shown to the user. */
const GRANULARITY_LABELS: Record<ReportGranularity, string> = {
  DAY: 'Days',
  WEEK: 'Weeks (Monday to Sunday)',
  MONTH: 'Months',
}

/** Messages of the API about each field of the report. */
const FIELD_PATTERNS = {
  from: /^from /,
  to: /^to /,
  granularity: /^granularity |periods/,
}

/**
 * How the stock of each product moved over a range: opening, receipts, shipments, write-offs and
 * closing quantity, a small line of the quantity per period, and on request the breakdown by
 * period. A cancellation counts in the period it happened, as a negative value.
 *
 * @returns The page.
 */
export function MovementDynamicsPage() {
  const today = todayCalendarDate()
  const [listParams, changeListParams] = useListParams({
    from: monthStartDate(),
    to: today,
    granularity: 'DAY',
    search: '',
    categoryId: '',
    sortOrder: 'asc',
    page: '1',
    pageSize: DEFAULT_PAGE_SIZE.toString(),
  })
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(new Set())
  const searchTerm = useDebouncedValue(listParams.search, SEARCH_DELAY_MS).trim()
  const sortOrder = pickOption(listParams.sortOrder, ['asc', 'desc'], 'asc')
  const granularity = pickOption(listParams.granularity, GRANULARITIES, 'DAY')
  const page = toPageNumber(listParams.page)
  const pageSize = toPageSize(listParams.pageSize)
  const report = useQuery(
    dynamicsReportQuery({
      from: listParams.from,
      to: listParams.to,
      granularity,
      search: searchTerm || undefined,
      categoryId: listParams.categoryId || undefined,
      page,
      pageSize,
      sortOrder,
    }),
  )
  const { fieldErrors, listError } = placeFilterErrors(report.error, FIELD_PATTERNS)
  const reportData = report.data

  /**
   * Opens or closes the breakdown of a product.
   *
   * @param productId - The product.
   */
  function togglePeriods(productId: string): void {
    setExpandedIds((openIds) => {
      const nextIds = new Set(openIds)
      if (!nextIds.delete(productId)) {
        nextIds.add(productId)
      }
      return nextIds
    })
  }

  const columns: TableColumn<DynamicsRow>[] = [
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
          <span className="text-ink-muted block text-xs">
            <span className="font-mono">{row.product.sku}</span> · {row.product.unitCode}
          </span>
        </>
      ),
    },
    {
      header: 'Opening',
      isNumeric: true,
      renderCell: (row) => formatQuantity(row.openingQuantity),
    },
    { header: 'Receipts', isNumeric: true, renderCell: (row) => formatQuantity(row.receipts) },
    { header: 'Shipments', isNumeric: true, renderCell: (row) => formatQuantity(row.shipments) },
    { header: 'Write-offs', isNumeric: true, renderCell: (row) => formatQuantity(row.writeOffs) },
    {
      header: 'Closing',
      isNumeric: true,
      className: 'font-semibold',
      renderCell: (row) => formatQuantity(row.closingQuantity),
    },
    {
      header: 'Over the range',
      renderCell: (row) => (
        <ClosingSparkline
          openingQuantity={row.openingQuantity}
          periods={row.periods}
          unitCode={row.product.unitCode}
        />
      ),
    },
    {
      header: 'Actions',
      isActions: true,
      renderCell: (row) => {
        const isExpanded = expandedIds.has(row.product.productId)
        return (
          <Button
            variant="link"
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Hide' : 'Show'} the periods of ${row.product.name}`}
            onClick={() => {
              togglePeriods(row.product.productId)
            }}
          >
            {isExpanded ? 'Hide periods' : 'Periods'}
          </Button>
        )
      },
    },
  ]

  return (
    <>
      <PageHeader
        title="Movement dynamics"
        description={
          reportData
            ? `${formatCalendarDate(reportData.from)} to ${formatCalendarDate(reportData.to)}, ${reportData.periods.length.toString()} ${GRANULARITY_LABELS[reportData.granularity].split(' ')[0]?.toLowerCase() ?? ''}. Quantities only.`
            : 'Receipts, shipments and write-offs of each product over a range. Quantities only.'
        }
      />
      <FilterBar>
        <TextField
          label="From"
          type="date"
          fieldClassName="w-40"
          max={today}
          isRequired
          value={listParams.from}
          error={fieldErrors.from}
          onChange={(event) => {
            changeListParams({ from: event.target.value })
          }}
        />
        <TextField
          label="To"
          type="date"
          fieldClassName="w-40"
          max={today}
          isRequired
          value={listParams.to}
          error={fieldErrors.to}
          onChange={(event) => {
            changeListParams({ to: event.target.value })
          }}
        />
        <SelectField
          label="Periods"
          fieldClassName="w-52"
          value={granularity}
          error={fieldErrors.granularity}
          onChange={(event) => {
            changeListParams({ granularity: event.target.value })
          }}
        >
          {GRANULARITIES.map((knownGranularity) => (
            <option key={knownGranularity} value={knownGranularity}>
              {GRANULARITY_LABELS[knownGranularity]}
            </option>
          ))}
        </SelectField>
        <ReportFilters
          searchText={listParams.search}
          categoryId={listParams.categoryId}
          onFilterChange={changeListParams}
        />
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Movement dynamics"
          columns={columns}
          rows={reportData?.items}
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
          renderExpansion={(row) =>
            reportData && expandedIds.has(row.product.productId) ? (
              <DynamicsPeriods
                dynamicsRow={row}
                periods={reportData.periods}
                granularity={reportData.granularity}
              />
            ) : null
          }
          emptyState={
            <EmptyState title="No movements to show">
              No product matching the filters had a movement up to the end of the range.
            </EmptyState>
          }
        />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={reportData?.total ?? 0}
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
