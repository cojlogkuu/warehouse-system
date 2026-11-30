import { useQuery } from '@tanstack/react-query'
import { COUNTERPARTY_TYPE_LABELS } from '@/common/constants'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { categoryListQuery } from '@/features/categories/categories.api'
import { counterpartyListQuery } from '@/features/counterparties/counterparties.api'
import type {
  Counterparty,
  CounterpartySummary,
} from '@/features/counterparties/counterparties.types'
import { ProductForm, type SupplierOption } from '@/features/products/product-form'
import type { Product } from '@/features/products/products.types'
import { unitListQuery } from '@/features/units/units.api'

/**
 * Lists who can be chosen as supplier: active counterparties of a supplying type. The current
 * supplier of the product stays in the list even if it no longer qualifies, so that saving other
 * fields does not silently remove it.
 *
 * @param activeCounterparties - All active counterparties.
 * @param currentSupplier - Supplier of the edited product.
 * @returns The options.
 */
function toSupplierOptions(
  activeCounterparties: Counterparty[],
  currentSupplier: CounterpartySummary | null | undefined,
): SupplierOption[] {
  const options = activeCounterparties
    .filter((counterparty) => counterparty.type !== 'CUSTOMER')
    .map((counterparty) => ({ supplierId: counterparty.id, label: counterparty.name }))
  if (currentSupplier && !options.some((option) => option.supplierId === currentSupplier.id)) {
    const reason = currentSupplier.isActive
      ? COUNTERPARTY_TYPE_LABELS[currentSupplier.type].toLowerCase()
      : 'inactive'
    options.unshift({
      supplierId: currentSupplier.id,
      label: `${currentSupplier.name} (${reason})`,
    })
  }
  return options
}

/** Props of the product editor. */
interface ProductEditorProps {
  /** The product to edit; omitted for a new one. */
  product?: Product
  /** Runs after the product has been saved. */
  onSaved: (savedProduct: Product) => void
  /** Leaves the form of a new product. */
  onCancel?: () => void
}

/**
 * Loads the categories, units and suppliers and then shows the product form.
 *
 * @param props - The product and the handlers.
 * @returns The form, or the state of its choices.
 */
export function ProductEditor({ product, onSaved, onCancel }: ProductEditorProps) {
  const categoryList = useQuery(categoryListQuery())
  const unitList = useQuery(unitListQuery())
  const counterpartyList = useQuery(counterpartyListQuery({ isActive: true }))

  if (categoryList.data && unitList.data && counterpartyList.data) {
    return (
      <ProductForm
        product={product}
        categories={categoryList.data}
        units={unitList.data}
        suppliers={toSupplierOptions(counterpartyList.data, product?.supplier)}
        onSaved={onSaved}
        onCancel={onCancel}
      />
    )
  }
  const loadError = categoryList.error ?? unitList.error ?? counterpartyList.error
  return loadError ? (
    <ErrorState
      error={loadError}
      onRetry={() => {
        void categoryList.refetch()
        void unitList.refetch()
        void counterpartyList.refetch()
      }}
    />
  ) : (
    <LoadingState />
  )
}
