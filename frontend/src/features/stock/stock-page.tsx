import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { SEARCH_DELAY_MS } from '@/common/constants'
import { formatQuantity } from '@/common/format'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { useListParams } from '@/common/use-list-params'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { SearchField } from '@/components/search-field'
import { SelectField } from '@/components/select-field'
import { Tag } from '@/components/tag'
import { categoryListQuery } from '@/features/categories/categories.api'
import { stockListQuery } from '@/features/stock/stock.api'
import type { StockLevel } from '@/features/stock/stock.types'

const DEFAULT_PARAMS = { search: '', categoryId: '', low: '' }

/**
 * Current stock of the active products with their minimum, filtered by search, category and low
 * stock. The filters are kept in the address.
 *
 * @returns The page.
 */
export function StockPage() {
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const searchTerm = useDebouncedValue(listParams.search, SEARCH_DELAY_MS).trim()
  const isLowOnly = listParams.low === 'true'
  const categoryList = useQuery(categoryListQuery())
  const stockList = useQuery(
    stockListQuery({
      search: searchTerm || undefined,
      categoryId: listParams.categoryId || undefined,
      lowStock: isLowOnly ? true : undefined,
    }),
  )
  const lowCount = stockList.data?.filter((level) => level.lowStock).length ?? 0

  const columns: TableColumn<StockLevel>[] = [
    {
      header: 'SKU',
      className: 'font-mono wrap-anywhere min-w-28',
      renderCell: (level) => level.sku,
    },
    {
      header: 'Product',
      className: 'min-w-56 wrap-anywhere',
      renderCell: (level) => (
        <Link
          to={`/products/${level.productId}`}
          className="text-accent font-medium underline-offset-4 hover:underline"
        >
          {level.name}
        </Link>
      ),
    },
    {
      header: 'Category',
      className: 'min-w-36 wrap-anywhere',
      renderCell: (level) => level.category.name,
    },
    {
      header: 'Status',
      renderCell: (level) => (level.lowStock ? <Tag tone="caution">Low stock</Tag> : null),
    },
    {
      header: 'On hand',
      isNumeric: true,
      renderCell: (level) => (
        <>
          {formatQuantity(level.quantity)} <span className="text-ink-muted">{level.unit.code}</span>
        </>
      ),
    },
    {
      header: 'Minimum',
      isNumeric: true,
      renderCell: (level) => formatQuantity(level.minStockLevel),
    },
  ]

  return (
    <>
      <PageHeader
        title="Stock"
        description="Quantities on hand of the active products, as posted documents left them."
      />
      <FilterBar>
        <SearchField
          placeholder="Name or SKU"
          searchText={listParams.search}
          onSearch={(search) => {
            changeListParams({ search })
          }}
        />
        <SelectField
          label="Category"
          fieldClassName="w-44"
          value={listParams.categoryId}
          onChange={(event) => {
            changeListParams({ categoryId: event.target.value })
          }}
        >
          <option value="">Any category</option>
          {categoryList.data?.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Stock level"
          fieldClassName="w-36"
          value={listParams.low}
          onChange={(event) => {
            changeListParams({ low: event.target.value })
          }}
        >
          <option value="">Any level</option>
          <option value="true">Low stock</option>
        </SelectField>
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Stock"
          columns={columns}
          rows={stockList.data}
          rowKey={(level) => level.productId}
          loadError={stockList.error}
          onRetry={() => void stockList.refetch()}
          isStale={stockList.isPlaceholderData}
          emptyState={
            <EmptyState title="No products found">
              {isLowOnly
                ? 'No product is at or below its minimum.'
                : 'Change the search or the filters.'}
            </EmptyState>
          }
        />
        {stockList.data && stockList.data.length > 0 && (
          <p aria-live="polite" className="text-ink-muted pt-3">
            {stockList.data.length} products
            {lowCount > 0 && ` · ${lowCount.toString()} at or below the minimum`}
          </p>
        )}
      </div>
    </>
  )
}
