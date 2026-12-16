import { useQuery } from '@tanstack/react-query'
import { DEFAULT_PAGE_SIZE } from '@/common/constants'
import { pickOption, toPageNumber, toPageSize, useListParams } from '@/common/use-list-params'
import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { Pagination } from '@/components/pagination'
import { Panel } from '@/components/panel'
import { MovementTable } from '@/features/stock/movement-table'
import { movementListQuery } from '@/features/stock/stock.api'

/** Parameters of the history in the address; prefixed so that they do not clash with the page. */
const DEFAULT_PARAMS = {
  historyOrder: 'desc',
  historyPage: '1',
  historySize: DEFAULT_PAGE_SIZE.toString(),
}

/** Props of the movement history of a product. */
interface ProductMovementsPanelProps {
  /** Identifier of the product. */
  productId: string
}

/**
 * The ledger entries of one product, newest first, with paging kept in the address.
 *
 * @param props - The product.
 * @returns The panel.
 */
export function ProductMovementsPanel({ productId }: ProductMovementsPanelProps) {
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const sortOrder = pickOption(listParams.historyOrder, ['asc', 'desc'], 'desc')
  const page = toPageNumber(listParams.historyPage)
  const pageSize = toPageSize(listParams.historySize)
  const movementPage = useQuery(movementListQuery({ productId, page, pageSize, sortOrder }))

  return (
    <Panel title="Movement history">
      <div className="flex flex-col">
        <MovementTable
          label="Movement history"
          movements={movementPage.data?.items}
          loadError={movementPage.error}
          onRetry={() => void movementPage.refetch()}
          isStale={movementPage.isPlaceholderData}
          isProductShown={false}
          sortOrder={sortOrder}
          onSortOrderChange={(nextOrder) => {
            changeListParams({ historyOrder: nextOrder })
          }}
          emptyState={
            <EmptyState title="No movements yet">
              The product has not been on a posted document.
            </EmptyState>
          }
        />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={movementPage.data?.total ?? 0}
          onPageChange={(nextPage) => {
            changeListParams({ historyPage: nextPage.toString() })
          }}
          onPageSizeChange={(nextSize) => {
            changeListParams({ historySize: nextSize.toString() })
          }}
        />
        {(movementPage.data?.total ?? 0) > 0 && (
          <div className="pt-3">
            <ButtonLink variant="link" to={`/movements?productId=${productId}`}>
              Open in Movements
            </ButtonLink>
          </div>
        )}
      </div>
    </Panel>
  )
}
