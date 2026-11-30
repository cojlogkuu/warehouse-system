import { keepPreviousData, queryOptions, type QueryClient } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { Page } from '@/common/types'
import type { Product, ProductFilter, ProductPayload } from '@/features/products/products.types'

/**
 * Describes the query of one page of products. The previous page stays on screen while the next
 * one loads.
 *
 * @param filter - Conditions, order and position of the page.
 * @returns The query options.
 */
export function productListQuery(filter: ProductFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.products, 'list', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Page<Product>>('/products', { params: filter, signal })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Describes the query of one product.
 *
 * @param productId - Identifier of the product.
 * @returns The query options.
 */
export function productQuery(productId: string) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.products, 'detail', productId],
    queryFn: async ({ signal }) => {
      // The identifier comes from the address bar, so it must not change the path
      const response = await httpClient.get<Product>(`/products/${encodeURIComponent(productId)}`, {
        signal,
      })
      return response.data
    },
  })
}

/**
 * Creates a product.
 *
 * @param newProduct - Values of the product.
 * @returns The created product.
 * @throws ApiError if the SKU is taken or a reference cannot be used.
 */
export async function createProduct(newProduct: ProductPayload): Promise<Product> {
  const response = await httpClient.post<Product>('/products', newProduct)
  return response.data
}

/**
 * Changes a product.
 *
 * @param productId - Identifier of the product.
 * @param productChanges - Values to change; a supplier is checked only if sent.
 * @returns The changed product.
 * @throws ApiError if the SKU is taken or a reference cannot be used.
 */
export async function updateProduct(
  productId: string,
  productChanges: Partial<ProductPayload>,
): Promise<Product> {
  const response = await httpClient.patch<Product>(`/products/${productId}`, productChanges)
  return response.data
}

/**
 * Deactivates a product, or restores it. Products are never deleted.
 *
 * @param productId - Identifier of the product.
 * @param isActive - The wanted state.
 * @returns A promise that resolves once the state is stored.
 */
export async function setProductActive(productId: string, isActive: boolean): Promise<void> {
  if (isActive) {
    await httpClient.patch(`/products/${productId}`, { isActive })
  } else {
    await httpClient.delete(`/products/${productId}`)
  }
}

/**
 * Reloads everything that shows products.
 *
 * @param queryClient - Cache of server data.
 * @returns A promise that resolves once the shown data is fresh.
 */
export function refreshProducts(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products })
}
