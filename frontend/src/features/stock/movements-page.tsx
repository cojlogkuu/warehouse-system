import { useQuery } from '@tanstack/react-query'
import { DEFAULT_PAGE_SIZE, DOCUMENT_TYPE_LABELS } from '@/common/constants'
import { todayCalendarDate } from '@/common/format'
import { placeFilterErrors } from '@/common/form-errors'
import { pickOption, toPageNumber, toPageSize, useListParams } from '@/common/use-list-params'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { Icon } from '@/components/icon'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { SelectField } from '@/components/select-field'
import { TextField } from '@/components/text-field'
import { documentQuery } from '@/features/documents/documents.api'
import { ProductPicker } from '@/features/products/product-picker'
import { productQuery } from '@/features/products/products.api'
import { MovementTable } from '@/features/stock/movement-table'
import { movementListQuery } from '@/features/stock/stock.api'
import type { MovementType } from '@/features/stock/stock.types'

const MOVEMENT_TYPES: readonly MovementType[] = ['RECEIPT', 'SHIPMENT', 'WRITE_OFF']

const DEFAULT_PARAMS = {
  productId: '',
  type: '',
  documentId: '',
  from: '',
  to: '',
  sortOrder: 'desc',
  page: '1',
  pageSize: DEFAULT_PAGE_SIZE.toString(),
}

/** Messages of the API about each date filter. */
const DATE_PATTERNS = { from: /^from /, to: /^to / }

/**
 * The ledger: every movement of posted and cancelled documents, newest first, filtered by product,
 * type, document and period. Filters, order and page are kept in the address.
 *
 * @returns The page.
 */
export function MovementsPage() {
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const sortOrder = pickOption(listParams.sortOrder, ['asc', 'desc'], 'desc')
  const page = toPageNumber(listParams.page)
  const pageSize = toPageSize(listParams.pageSize)
  const movementType = MOVEMENT_TYPES.find((type) => type === listParams.type)
  const chosenProduct = useQuery({
    ...productQuery(listParams.productId),
    enabled: listParams.productId !== '',
  })
  const filteredDocument = useQuery({
    ...documentQuery(listParams.documentId),
    enabled: listParams.documentId !== '',
  })
  const movementPage = useQuery(
    movementListQuery({
      productId: listParams.productId || undefined,
      type: movementType,
      documentId: listParams.documentId || undefined,
      from: listParams.from || undefined,
      to: listParams.to || undefined,
      page,
      pageSize,
      sortOrder,
    }),
  )
  const { fieldErrors, listError } = placeFilterErrors(movementPage.error, DATE_PATTERNS)
  const today = todayCalendarDate()
  const productText = chosenProduct.data
    ? `${chosenProduct.data.sku} · ${chosenProduct.data.name}`
    : listParams.productId && 'Selected product'

  return (
    <>
      <PageHeader
        title="Movements"
        description="The stock ledger: every receipt, shipment and write-off that was posted or reversed."
      />
      <FilterBar>
        <ProductPicker
          label="Product"
          fieldClassName="w-72"
          includeInactive
          placeholder="Any product"
          selectedText={productText}
          onSelect={(product) => {
            changeListParams({ productId: product.id })
          }}
          onClear={() => {
            changeListParams({ productId: '' })
          }}
        />
        <SelectField
          label="Type"
          fieldClassName="w-36"
          value={movementType ?? ''}
          onChange={(event) => {
            changeListParams({ type: event.target.value })
          }}
        >
          <option value="">Any type</option>
          {MOVEMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {DOCUMENT_TYPE_LABELS[type]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="From"
          type="date"
          fieldClassName="w-40"
          max={today}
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
          value={listParams.to}
          error={fieldErrors.to}
          onChange={(event) => {
            changeListParams({ to: event.target.value })
          }}
        />
        {listParams.documentId && (
          <div className="flex h-9 items-center gap-2">
            <span className="caption-label">Document</span>
            <span className="border-line-strong bg-surface inline-flex items-center gap-1 rounded-sm border py-0.5 pr-1 pl-2">
              <span className="font-mono">{filteredDocument.data?.number ?? '…'}</span>
              <Button
                variant="link"
                aria-label="Remove the document filter"
                className="text-ink-muted"
                onClick={() => {
                  changeListParams({ documentId: '' })
                }}
              >
                <Icon name="close" />
              </Button>
            </span>
          </div>
        )}
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <MovementTable
          label="Movements"
          movements={movementPage.data?.items}
          loadError={listError}
          onRetry={() => void movementPage.refetch()}
          isStale={movementPage.isPlaceholderData}
          sortOrder={sortOrder}
          onSortOrderChange={(nextOrder) => {
            changeListParams({ sortOrder: nextOrder })
          }}
          emptyState={
            <EmptyState title="No movements found">
              Movements appear when documents are posted. Change the filters to see more.
            </EmptyState>
          }
        />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={movementPage.data?.total ?? 0}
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
