import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { Page } from '@/common/types'
import type {
  MovementFilter,
  StockFilter,
  StockLevel,
  StockMovement,
} from '@/features/stock/stock.types'

/**
 * Describes the query of the current stock of the active products, ordered by name.
 *
 * @param filter - Search term, category and low-stock condition.
 * @returns The query options.
 */
export function stockListQuery(filter: StockFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.stock, 'list', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<StockLevel[]>('/stock', { params: filter, signal })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Describes the query of one page of the movement history, newest first unless told otherwise.
 *
 * @param filter - Conditions, order and position of the page.
 * @returns The query options.
 */
export function movementListQuery(filter: MovementFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.movements, 'list', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Page<StockMovement>>('/stock/movements', {
        params: filter,
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}
