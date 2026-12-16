import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { Category, CategoryPayload } from '@/features/categories/categories.types'

/**
 * Describes the query of all categories, ordered by name.
 *
 * @returns The query options.
 */
export function categoryListQuery() {
  return queryOptions({
    queryKey: [...QUERY_KEYS.categories, 'list'],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Category[]>('/categories', { signal })
      return response.data
    },
  })
}

/**
 * Creates a category, or changes an existing one.
 *
 * @param payload - Values of the category.
 * @param categoryId - The category to change; omitted for a new one.
 * @returns The saved category.
 */
export async function saveCategory(
  payload: CategoryPayload,
  categoryId?: string,
): Promise<Category> {
  const response = categoryId
    ? await httpClient.patch<Category>(`/categories/${categoryId}`, payload)
    : await httpClient.post<Category>('/categories', payload)
  return response.data
}

/**
 * Deletes an unused category.
 *
 * @param categoryId - Identifier of the category.
 * @returns A promise that resolves once it is deleted.
 * @throws ApiError if products use the category.
 */
export async function deleteCategory(categoryId: string): Promise<void> {
  await httpClient.delete(`/categories/${categoryId}`)
}

/**
 * Reloads everything that shows categories.
 *
 * @param queryClient - Cache of server data.
 * @returns A promise that resolves once the shown data is fresh.
 */
export async function refreshCategories(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products }),
  ])
}
