import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsOptional, IsUUID } from 'class-validator'
import { PageQueryDto } from '../../common/pagination.dto'
import { IsCalendarDate, IsSearchTerm, toMoney, toQuantity } from '../../common/validators'
import type { Prisma } from '../../generated/prisma/client'
import { ValuationMethod } from '../../generated/prisma/enums'
import type { LevelWithRelations } from '../stock/stock.dto'
import type { LedgerFilter } from '../stock/stock.types'
import { ReportGranularity } from './reports.types'
import type { ProductValuation } from './valuation/valuation-strategy'

/**
 * Filters and paging shared by the reports. Rows are products that appear in the ledger up to
 * the report date, ordered by name.
 */
export class ReportFilterDto extends PageQueryDto {
  /** Only products of this category. */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string

  /** Only this product. */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  productId?: string

  /** Part of the product name or article number. */
  @IsSearchTerm()
  search?: string

  /**
   * Turns the filters into the conditions of the ledger reads.
   *
   * @param occurredBefore - End of the report (exclusive moment).
   * @returns The ledger conditions.
   */
  toLedgerFilter(occurredBefore: Date): LedgerFilter {
    return {
      productIds: this.productId ? [this.productId] : undefined,
      categoryId: this.categoryId,
      search: this.search,
      occurredBefore,
    }
  }
}

/**
 * Query parameters of the stock on a date.
 */
export class StockOnDateQueryDto extends ReportFilterDto {
  /** Report date (end of that day, server time zone); today by default, never in the future. */
  @IsCalendarDate()
  date?: string
}

/**
 * Query parameters of the movement dynamics.
 */
export class MovementDynamicsQueryDto extends ReportFilterDto {
  /** First day of the period (server time zone), inclusive. */
  @IsCalendarDate({ required: true })
  from: string

  /** Last day of the period (server time zone), inclusive; not in the future. */
  @IsCalendarDate({ required: true })
  to: string

  /** Length of the sub-periods. */
  @ApiPropertyOptional({
    enum: ReportGranularity,
    enumName: 'ReportGranularity',
    default: ReportGranularity.DAY,
  })
  @IsEnum(ReportGranularity)
  granularity: ReportGranularity = ReportGranularity.DAY
}

/**
 * Query parameters of the financial valuation.
 */
export class ValuationQueryDto extends ReportFilterDto {
  /** Report date (end of that day, server time zone); today by default, never in the future. */
  @IsCalendarDate()
  date?: string

  /** Valuation method; the default method of the settings if omitted. */
  @ApiPropertyOptional({ enum: ValuationMethod, enumName: 'ValuationMethod' })
  @IsOptional()
  @IsEnum(ValuationMethod)
  method?: ValuationMethod
}

/**
 * The product of a report row.
 */
export class ReportProductDto {
  /** Identifier of the product. */
  @ApiProperty({ format: 'uuid' })
  productId: string

  /** Article number. */
  @ApiProperty()
  sku: string

  /** Name. */
  @ApiProperty()
  name: string

  /** Code of the unit of measure. */
  @ApiProperty({ example: 'pcs' })
  unitCode: string

  /** Identifier of the category. */
  @ApiProperty({ format: 'uuid' })
  categoryId: string

  /** Name of the category. */
  @ApiProperty()
  categoryName: string

  /** Whether the product is active in the catalog. */
  @ApiProperty()
  isActive: boolean

  /**
   * Maps a stored product to the product of a report row.
   *
   * @param product - Stored product with category and unit.
   * @returns The report product.
   */
  static fromRecord(product: LevelWithRelations): ReportProductDto {
    return Object.assign(new ReportProductDto(), {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      unitCode: product.unit.code,
      categoryId: product.categoryId,
      categoryName: product.category.name,
      isActive: product.isActive,
    })
  }
}

/**
 * Quantity of one product on the report date.
 */
export class StockOnDateRowDto {
  /** The product. */
  @ApiProperty({ type: ReportProductDto })
  product: ReportProductDto

  /** Quantity on hand at the end of the report date. */
  @ApiProperty({ example: '12.000' })
  quantity: string
}

/**
 * Stock on a date: quantities from the ledger, one page of products.
 */
export class StockOnDateReportDto {
  /** Report date. */
  @ApiProperty({ format: 'date' })
  date: string

  /** Rows of the page. */
  @ApiProperty({ type: [StockOnDateRowDto] })
  items: StockOnDateRowDto[]

  /** Number of products on all pages. */
  @ApiProperty({ type: 'integer' })
  total: number

  /** Number of this page. */
  @ApiProperty({ type: 'integer' })
  page: number

  /** Requested number of rows per page. */
  @ApiProperty({ type: 'integer' })
  pageSize: number
}

/**
 * Boundaries of one period of the movement dynamics.
 */
export class ReportPeriodDto {
  /** First day. */
  @ApiProperty({ format: 'date' })
  start: string

  /** Last day. */
  @ApiProperty({ format: 'date' })
  end: string
}

/**
 * Movements of one product in one period. Reversals count in the type of their original, so a
 * cancellation in a later period shows as a negative value there.
 */
export class ProductPeriodDto {
  /** First day of the period. */
  @ApiProperty({ format: 'date' })
  start: string

  /** Received quantity (receipts minus reversed receipts). */
  @ApiProperty({ example: '10.000' })
  receipts: string

  /** Shipped quantity (shipments minus reversed shipments). */
  @ApiProperty({ example: '4.000' })
  shipments: string

  /** Written-off quantity (write-offs minus reversed write-offs). */
  @ApiProperty({ example: '1.000' })
  writeOffs: string

  /** Quantity at the end of the period. */
  @ApiProperty({ example: '25.000' })
  closingQuantity: string
}

/**
 * Movement dynamics of one product: opening, totals of the range, closing and the periods.
 * Closing = opening + receipts - shipments - write-offs.
 */
export class MovementDynamicsRowDto {
  /** The product. */
  @ApiProperty({ type: ReportProductDto })
  product: ReportProductDto

  /** Quantity at the start of the first day. */
  @ApiProperty({ example: '20.000' })
  openingQuantity: string

  /** Received quantity in the range. */
  @ApiProperty({ example: '10.000' })
  receipts: string

  /** Shipped quantity in the range. */
  @ApiProperty({ example: '4.000' })
  shipments: string

  /** Written-off quantity in the range. */
  @ApiProperty({ example: '1.000' })
  writeOffs: string

  /** Quantity at the end of the last day. */
  @ApiProperty({ example: '25.000' })
  closingQuantity: string

  /** The periods, in the order of the report periods. */
  @ApiProperty({ type: [ProductPeriodDto] })
  periods: ProductPeriodDto[]
}

/**
 * Movement dynamics over a range of days, one page of products.
 */
export class MovementDynamicsReportDto {
  /** First day of the range. */
  @ApiProperty({ format: 'date' })
  from: string

  /** Last day of the range. */
  @ApiProperty({ format: 'date' })
  to: string

  /** Length of the periods. */
  @ApiProperty({ enum: ReportGranularity, enumName: 'ReportGranularity' })
  granularity: ReportGranularity

  /** The periods, in time order. */
  @ApiProperty({ type: [ReportPeriodDto] })
  periods: ReportPeriodDto[]

  /** Rows of the page. */
  @ApiProperty({ type: [MovementDynamicsRowDto] })
  items: MovementDynamicsRowDto[]

  /** Number of products on all pages. */
  @ApiProperty({ type: 'integer' })
  total: number

  /** Number of this page. */
  @ApiProperty({ type: 'integer' })
  page: number

  /** Requested number of rows per page. */
  @ApiProperty({ type: 'integer' })
  pageSize: number
}

/**
 * Value of the stock of one product on the report date.
 */
export class ValuationRowDto {
  /** The product. */
  @ApiProperty({ type: ReportProductDto })
  product: ReportProductDto

  /** Quantity on hand. */
  @ApiProperty({ example: '5.000' })
  quantity: string

  /** Cost per unit: average of the units on hand, or the last purchase price. */
  @ApiProperty({ example: '8.00' })
  unitCost: string

  /** Value of the quantity on hand, rounded to cents. */
  @ApiProperty({ example: '40.00' })
  totalValue: string

  /**
   * Builds the row of a product from its valuation.
   *
   * @param product - Stored product with category and unit.
   * @param valuation - Its valuation.
   * @returns The row.
   */
  static fromValuation(product: LevelWithRelations, valuation: ProductValuation): ValuationRowDto {
    return Object.assign(new ValuationRowDto(), {
      product: ReportProductDto.fromRecord(product),
      quantity: toQuantity(valuation.quantity),
      unitCost: toMoney(valuation.unitCost),
      totalValue: toMoney(valuation.totalValue),
    })
  }
}

/**
 * Financial valuation of the stock on a date, one page of products.
 */
export class ValuationReportDto {
  /** Report date. */
  @ApiProperty({ format: 'date' })
  date: string

  /** Method used. */
  @ApiProperty({ enum: ValuationMethod, enumName: 'ValuationMethod' })
  method: ValuationMethod

  /** Sum of the rounded values of all matching products (all pages). */
  @ApiProperty({ example: '164.00' })
  totalValue: string

  /** Rows of the page. */
  @ApiProperty({ type: [ValuationRowDto] })
  items: ValuationRowDto[]

  /** Number of products on all pages. */
  @ApiProperty({ type: 'integer' })
  total: number

  /** Number of this page. */
  @ApiProperty({ type: 'integer' })
  page: number

  /** Requested number of rows per page. */
  @ApiProperty({ type: 'integer' })
  pageSize: number
}

/**
 * Formats a quantity of a report.
 *
 * @param quantity - The quantity, possibly missing for a product without entries.
 * @returns The quantity with three decimal places; `0.000` if missing.
 */
export function formatReportQuantity(quantity: Prisma.Decimal | undefined): string {
  return quantity ? toQuantity(quantity) : '0.000'
}
