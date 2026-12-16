import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/page-header'
import { Panel } from '@/components/panel'
import { ProductEditor } from '@/features/products/product-editor'

/**
 * Registers a new product.
 *
 * @returns The page.
 */
export function ProductCreatePage() {
  const navigate = useNavigate()
  return (
    <div className="pb-10">
      <PageHeader title="New product" backLink={{ label: 'All products', to: '/products' }} />
      <Panel className="max-w-4xl">
        <ProductEditor
          onSaved={(savedProduct) => {
            void navigate(`/products/${savedProduct.id}`, { replace: true })
          }}
          onCancel={() => {
            void navigate('/products')
          }}
        />
      </Panel>
    </div>
  )
}
