import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type {
  DynamicsFilter,
  DynamicsReport,
  StockOnDateFilter,
  StockOnDateReport,
  ValuationFilter,
  ValuationReport,
} from '@/features/reports/reports.types'

/**
 * Describes the query of the stock on a date. The previous answer stays on screen while the next
 * one loads.
 *
 * @param filter - Date, conditions and position of the page.
 * @returns The query options.
 */
export function stockOnDateQuery(filter: StockOnDateFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.reports, 'stock-on-date', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<StockOnDateReport>('/reports/stock-on-date', {
        params: filter,
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Describes the query of the movement dynamics over a range.
 *
 * @param filter - Range, period length, conditions and position of the page.
 * @returns The query options.
 */
export function dynamicsReportQuery(filter: DynamicsFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.reports, 'movement-dynamics', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<DynamicsReport>('/reports/movement-dynamics', {
        params: filter,
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Describes the query of the financial valuation.
 *
 * @param filter - Date, method, conditions and position of the page.
 * @returns The query options.
 */
export function valuationReportQuery(filter: ValuationFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.reports, 'valuation', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<ValuationReport>('/reports/valuation', {
        params: filter,
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}
