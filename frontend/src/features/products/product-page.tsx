import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { toApiError } from '@/api/api-error'
import { formatMoney, formatQuantity, formatTimestamp } from '@/common/format'
import { ActiveTag } from '@/components/active-tag'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DetailList } from '@/components/detail-list'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { PageHeader } from '@/components/page-header'
import { Panel } from '@/components/panel'
import { Tag } from '@/components/tag'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import { ProductDetails } from '@/features/products/product-details'
import { ProductEditor } from '@/features/products/product-editor'
import { productQuery, refreshProducts, setProductActive } from '@/features/products/products.api'
import type { Product } from '@/features/products/products.types'
import { ProductMovementsPanel } from '@/features/stock/product-movements-panel'

/**
 * Reads the filters of the list the visitor came from.
 *
 * @param locationState - State of the current history entry.
 * @returns The query string of the list, or an empty text.
 */
function readListSearch(locationState: unknown): string {
  const listSearch =
    typeof locationState === 'object' && locationState !== null && 'listSearch' in locationState
      ? locationState.listSearch
      : null
  return typeof listSearch === 'string' ? listSearch : ''
}

/**
 * One product: its stock figures and its description, editable for administrators and managers.
 *
 * @returns The page.
 */
export function ProductPage() {
  const { productId = '' } = useParams()
  const location = useLocation()
  const canManage = useAuth().allows('manageProducts')
  const queryClient = useQueryClient()
  const showToast = useToast()
  const productRecord = useQuery(productQuery(productId))
  const [isConfirming, setConfirming] = useState(false)
  const backLink = { label: 'All products', to: `/products${readListSearch(location.state)}` }
  const product = productRecord.data

  if (!product) {
    const failureKind = productRecord.error && toApiError(productRecord.error).kind
    // An address with a malformed identifier names no product either
    const isMissing = failureKind === 'not-found' || failureKind === 'validation'
    return (
      <>
        <PageHeader title="Product" backLink={backLink} />
        {isMissing ? (
          <EmptyState title="Product not found">There is no product at this address.</EmptyState>
        ) : productRecord.error ? (
          <ErrorState error={productRecord.error} onRetry={() => void productRecord.refetch()} />
        ) : (
          <LoadingState />
        )}
      </>
    )
  }

  /**
   * Deactivates or restores the product and reloads it.
   *
   * @param shownProduct - The product to switch.
   * @returns A promise that rejects if the server refuses.
   */
  async function confirmToggle(shownProduct: Product): Promise<void> {
    try {
      await setProductActive(shownProduct.id, !shownProduct.isActive)
      showToast(shownProduct.isActive ? 'Product deactivated' : 'Product reactivated')
    } finally {
      await refreshProducts(queryClient)
    }
  }

  return (
    <div className="pb-10">
      <PageHeader
        title={product.name}
        backLink={backLink}
        description={
          <>
            <span className="font-mono">{product.sku}</span> · {product.category.name}
          </>
        }
        actions={
          canManage && (
            <Button
              onClick={() => {
                setConfirming(true)
              }}
            >
              {product.isActive ? 'Deactivate' : 'Reactivate'}
            </Button>
          )
        }
      />
      <div className="flex max-w-4xl flex-col gap-4">
        <Panel title="Stock">
          <DetailList
            className="grid-cols-2 lg:grid-cols-4"
            entries={[
              {
                term: 'Quantity on hand',
                detail: (
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-section">
                      {formatQuantity(product.quantity)} {product.unit.code}
                    </span>
                    {product.lowStock && <Tag tone="caution">Low stock</Tag>}
                  </span>
                ),
              },
              {
                term: 'Minimum stock level',
                detail: (
                  <span className="text-section">
                    {formatQuantity(product.minStockLevel)} {product.unit.code}
                  </span>
                ),
              },
              {
                term: 'Selling price',
                detail: <span className="text-section">{formatMoney(product.price)}</span>,
              },
              { term: 'Status', detail: <ActiveTag isActive={product.isActive} /> },
            ]}
          />
          <p className="text-ink-muted mt-4 text-xs">
            Created {formatTimestamp(product.createdAt)} · last changed{' '}
            {formatTimestamp(product.updatedAt)}
          </p>
        </Panel>
        <Panel title="Details">
          {canManage ? (
            <ProductEditor
              key={product.id}
              product={product}
              onSaved={(savedProduct) => {
                queryClient.setQueryData(productQuery(savedProduct.id).queryKey, savedProduct)
              }}
            />
          ) : (
            <ProductDetails product={product} />
          )}
        </Panel>
        <ProductMovementsPanel productId={product.id} />
      </div>
      {isConfirming && (
        <ConfirmDialog
          title={product.isActive ? 'Deactivate product' : 'Reactivate product'}
          confirmLabel={product.isActive ? 'Deactivate' : 'Reactivate'}
          isDestructive={product.isActive}
          onConfirm={() => confirmToggle(product)}
          onClose={() => {
            setConfirming(false)
          }}
        >
          {product.isActive
            ? `“${product.name}” can no longer be added to new documents. Its stock and history stay.`
            : `“${product.name}” can be used in documents again.`}
        </ConfirmDialog>
      )}
    </div>
  )
}
