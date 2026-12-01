import type { SortOrder } from '@/common/types'
import type { ValuationMethod } from '@/features/settings/settings.types'

/** Length of a period of the movement dynamics. */
export type ReportGranularity = 'DAY' | 'WEEK' | 'MONTH'

/** A product as the reports show it. */
export interface ReportProduct {
  productId: string
  sku: string
  name: string
  unitCode: string
  categoryId: string
  categoryName: string
  isActive: boolean
}

/** Conditions and position shared by all reports. */
export interface ReportFilter {
  categoryId?: string | undefined
  search?: string | undefined
  page: number
  pageSize: number
  sortOrder: SortOrder
}

/** Query parameters of the stock on a date. */
export interface StockOnDateFilter extends ReportFilter {
  date?: string | undefined
}

/** One row of the stock on a date. */
export interface StockOnDateRow {
  product: ReportProduct
  quantity: string
}

/** The stock on a date, one page of products. */
export interface StockOnDateReport {
  date: string
  items: StockOnDateRow[]
  total: number
  page: number
  pageSize: number
}

/** Query parameters of the movement dynamics. */
export interface DynamicsFilter extends ReportFilter {
  from: string
  to: string
  granularity: ReportGranularity
}

/** One period of the range. */
export interface ReportPeriod {
  start: string
  end: string
}

/** Movements of one product in one period. */
export interface ProductPeriod {
  start: string
  receipts: string
  shipments: string
  writeOffs: string
  closingQuantity: string
}

/** Movements of one product over the range. */
export interface DynamicsRow {
  product: ReportProduct
  openingQuantity: string
  receipts: string
  shipments: string
  writeOffs: string
  closingQuantity: string
  periods: ProductPeriod[]
}

/** The movement dynamics, one page of products. */
export interface DynamicsReport {
  from: string
  to: string
  granularity: ReportGranularity
  periods: ReportPeriod[]
  items: DynamicsRow[]
  total: number
  page: number
  pageSize: number
}

/** Query parameters of the valuation. */
export interface ValuationFilter extends ReportFilter {
  date?: string | undefined
  method?: ValuationMethod | undefined
}

/** Value of one product. */
export interface ValuationRow {
  product: ReportProduct
  quantity: string
  unitCost: string
  totalValue: string
}

/** The valuation, one page of products; `totalValue` covers all pages. */
export interface ValuationReport {
  date: string
  method: ValuationMethod
  totalValue: string
  items: ValuationRow[]
  total: number
  page: number
  pageSize: number
}
