import { DetailList } from '@/components/detail-list'
import { Tag } from '@/components/tag'
import type { Product } from '@/features/products/products.types'

/** Props of the product details. */
interface ProductDetailsProps {
  /** The product to show. */
  product: Product
}

/**
 * Read-only description of a product, for users who may not change it.
 *
 * @param props - The product.
 * @returns The description list.
 */
export function ProductDetails({ product }: ProductDetailsProps) {
  const { supplier, unit } = product
  return (
    <DetailList
      entries={[
        { term: 'SKU', detail: <span className="font-mono">{product.sku}</span> },
        { term: 'Name', detail: product.name },
        { term: 'Description', detail: product.description, isWide: true },
        { term: 'Category', detail: product.category.name },
        { term: 'Unit of measure', detail: `${unit.name} (${unit.code})` },
        {
          term: 'Supplier',
          detail: supplier && (
            <>
              {supplier.name} {!supplier.isActive && <Tag tone="critical">Inactive</Tag>}
            </>
          ),
        },
      ]}
    />
  )
}
