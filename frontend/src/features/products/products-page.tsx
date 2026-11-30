import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router'
import { DEFAULT_PAGE_SIZE, SEARCH_DELAY_MS } from '@/common/constants'
import { formatDate, formatMoney, formatQuantity } from '@/common/format'
import { useDebouncedValue } from '@/common/use-debounced-value'
import {
  pickOption,
  toActiveFilter,
  toPageNumber,
  toPageSize,
  useListParams,
} from '@/common/use-list-params'
import { ActiveTag } from '@/components/active-tag'
import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { SearchField } from '@/components/search-field'
import { SelectField } from '@/components/select-field'
import { StatusFilter } from '@/components/status-filter'
import { Tag } from '@/components/tag'
import { useAuth } from '@/features/auth/use-auth'
import { categoryListQuery } from '@/features/categories/categories.api'
import { productListQuery } from '@/features/products/products.api'
import type { Product, ProductSortField } from '@/features/products/products.types'

const SORT_FIELDS: readonly ProductSortField[] = ['name', 'sku', 'price', 'quantity', 'createdAt']

const DEFAULT_PARAMS = {
  search: '',
  categoryId: '',
  stock: '',
  status: 'active',
  sortBy: 'name',
  sortOrder: 'asc',
  page: '1',
  pageSize: DEFAULT_PAGE_SIZE.toString(),
}

/** Values of the stock level filter, as the `lowStock` parameter of the API. */
const LOW_STOCK_FILTERS = new Map([
  ['low', true],
  ['enough', false],
])

/**
 * The product catalog: search, filters, sorting and pages, all kept in the address.
 *
 * @returns The page.
 */
export function ProductsPage() {
  const canManage = useAuth().allows('manageProducts')
  const location = useLocation()
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const searchTerm = useDebouncedValue(listParams.search, SEARCH_DELAY_MS).trim()
  const sortBy = pickOption(listParams.sortBy, SORT_FIELDS, 'name')
  const sortOrder = pickOption(listParams.sortOrder, ['asc', 'desc'], 'asc')
  const page = toPageNumber(listParams.page)
  const pageSize = toPageSize(listParams.pageSize)
  const categoryList = useQuery(categoryListQuery())
  const productPage = useQuery(
    productListQuery({
      search: searchTerm || undefined,
      categoryId: listParams.categoryId || undefined,
      lowStock: LOW_STOCK_FILTERS.get(listParams.stock),
      isActive: toActiveFilter(listParams.status),
      page,
      pageSize,
      sortBy,
      sortOrder,
    }),
  )
  const total = productPage.data?.total ?? 0

  const columns: TableColumn<Product>[] = [
    {
      header: 'SKU',
      sortKey: 'sku',
      className: 'font-mono wrap-anywhere min-w-28',
      renderCell: (product) => product.sku,
    },
    {
      header: 'Name',
      sortKey: 'name',
      className: 'min-w-56 wrap-anywhere',
      renderCell: (product) => (
        <>
          <Link
            to={`/products/${product.id}`}
            state={{ listSearch: location.search }}
            className="text-accent font-medium underline-offset-4 hover:underline"
          >
            {product.name}
          </Link>
          {product.supplier && (
            <span className="text-ink-muted block text-xs">{product.supplier.name}</span>
          )}
        </>
      ),
    },
    {
      header: 'Category',
      className: 'min-w-36 wrap-anywhere',
      renderCell: (product) => product.category.name,
    },
    {
      header: 'Quantity',
      sortKey: 'quantity',
      isNumeric: true,
      renderCell: (product) => (
        <>
          {formatQuantity(product.quantity)}{' '}
          <span className="text-ink-muted">{product.unit.code}</span>
          {product.lowStock && (
            <span className="block">
              <Tag tone="caution">Low stock</Tag>
            </span>
          )}
        </>
      ),
    },
    {
      header: 'Minimum',
      isNumeric: true,
      renderCell: (product) => formatQuantity(product.minStockLevel),
    },
    {
      header: 'Price',
      sortKey: 'price',
      isNumeric: true,
      renderCell: (product) => formatMoney(product.price),
    },
    {
      header: 'Created',
      sortKey: 'createdAt',
      className: 'whitespace-nowrap',
      renderCell: (product) => formatDate(product.createdAt),
    },
    { header: 'Status', renderCell: (product) => <ActiveTag isActive={product.isActive} /> },
  ]

  const isPastEnd = total > 0 && productPage.data?.items.length === 0

  return (
    <>
      <PageHeader
        title="Products"
        description="The catalog with the current stock of every product."
        actions={
          canManage && (
            <ButtonLink variant="primary" to="/products/new">
              New product
            </ButtonLink>
          )
        }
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
          value={listParams.stock}
          onChange={(event) => {
            changeListParams({ stock: event.target.value })
          }}
        >
          <option value="">Any level</option>
          <option value="low">Low stock</option>
          <option value="enough">Not low</option>
        </SelectField>
        <StatusFilter
          status={listParams.status}
          onStatusChange={(status) => {
            changeListParams({ status })
          }}
        />
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Products"
          columns={columns}
          rows={productPage.data?.items}
          rowKey={(product) => product.id}
          loadError={productPage.error}
          onRetry={() => void productPage.refetch()}
          isStale={productPage.isPlaceholderData}
          sorting={{
            sortBy,
            sortOrder,
            onSortChange: (nextSortBy, nextOrder) => {
              changeListParams({ sortBy: nextSortBy, sortOrder: nextOrder })
            },
          }}
          emptyState={
            isPastEnd ? (
              <EmptyState
                title="This page is empty"
                action={
                  <Button
                    onClick={() => {
                      changeListParams({ page: '1' })
                    }}
                  >
                    Go to the first page
                  </Button>
                }
              >
                The list has become shorter.
              </EmptyState>
            ) : (
              <EmptyState title="No products found">Change the search or the filters.</EmptyState>
            )
          }
        />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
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
