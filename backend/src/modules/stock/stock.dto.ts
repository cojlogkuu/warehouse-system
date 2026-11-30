import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsIn, IsOptional, IsUUID } from 'class-validator'
import { PageQueryDto, SORT_ORDERS, type SortOrder } from '../../common/pagination.dto'
import {
  IsBooleanQuery,
  IsCalendarDate,
  IsSearchTerm,
  toMoney,
  toQuantity,
} from '../../common/validators'
import type { Prisma } from '../../generated/prisma/client'
import { DocumentType, MovementType } from '../../generated/prisma/enums'
import { CategoryDto } from '../categories/categories.dto'
import { ProductSummaryDto } from '../products/products.dto'
import { UnitDto } from '../units/units.dto'
import { isLowStock } from './stock-level.service'

/** A stored movement together with its product and document. */
export type MovementWithRelations = Prisma.StockMovementGetPayload<{
  include: {
    product: { select: { id: true; sku: true; name: true } }
    document: { select: { id: true; number: true; type: true } }
  }
}>

/** A stored product together with its category and unit. */
export type LevelWithRelations = Prisma.ProductGetPayload<{
  include: { category: true; unit: true }
}>

/**
 * Query parameters of the stock level list.
 */
export class StockLevelQueryDto {
  /** Part of the name or of the article number. */
  @IsSearchTerm()
  search?: string

  /** Only products of this category. */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string

  /** Only products whose stock is low, or only those whose stock is not. */
  @IsBooleanQuery()
  lowStock?: boolean
}

/**
 * Current stock of an active product.
 */
export class StockLevelDto {
  /** Identifier of the product. */
  @ApiProperty({ format: 'uuid' })
  productId: string

  /** Article number. */
  @ApiProperty()
  sku: string

  /** Name. */
  @ApiProperty()
  name: string

  /** Category. */
  @ApiProperty({ type: CategoryDto })
  category: CategoryDto

  /** Unit of measure. */
  @ApiProperty({ type: UnitDto })
  unit: UnitDto

  /** Quantity on hand. */
  @ApiProperty({ example: '3.000' })
  quantity: string

  /** Low-stock threshold; 0 means none. */
  @ApiProperty({ example: '5.000' })
  minStockLevel: string

  /** Whether there is a threshold and the quantity is at or below it. */
  @ApiProperty()
  lowStock: boolean

  /**
   * Maps a stored product to its stock level.
   *
   * @param product - Stored product with category and unit.
   * @returns The stock level of that product.
   */
  static fromRecord(product: LevelWithRelations): StockLevelDto {
    return Object.assign(new StockLevelDto(), {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      category: CategoryDto.fromRecord(product.category),
      unit: UnitDto.fromRecord(product.unit),
      quantity: toQuantity(product.quantity),
      minStockLevel: toQuantity(product.minStockLevel),
      lowStock: isLowStock(product.quantity, product.minStockLevel),
    })
  }
}

/**
 * Query parameters of the movement history.
 */
export class MovementQueryDto extends PageQueryDto {
  /** Only movements of this product. */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  productId?: string

  /** Only movements of this kind. */
  @ApiPropertyOptional({ enum: MovementType, enumName: 'MovementType' })
  @IsOptional()
  @IsEnum(MovementType)
  type?: MovementType

  /** Only movements of this document. */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  documentId?: string

  /** First day of the period (server time zone), inclusive. */
  @IsCalendarDate()
  from?: string

  /** Last day of the period (server time zone), inclusive. */
  @IsCalendarDate()
  to?: string

  /** Direction of the time order; the newest movements come first by default. */
  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsIn(SORT_ORDERS)
  sortOrder: SortOrder = 'desc'
}

/**
 * The document behind a movement.
 */
export class MovementDocumentDto {
  /** Identifier. */
  @ApiProperty({ format: 'uuid' })
  id: string

  /** Number of the document. */
  @ApiProperty({ example: 'RCP-2026-000001' })
  number: string

  /** Kind of the document. */
  @ApiProperty({ enum: DocumentType, enumName: 'DocumentType' })
  type: DocumentType
}

/**
 * One entry of the stock ledger.
 */
export class StockMovementDto {
  /** Identifier. */
  @ApiProperty({ format: 'uuid' })
  id: string

  /** Kind of the movement; a reversal keeps the kind of the movement it reverses. */
  @ApiProperty({ enum: MovementType, enumName: 'MovementType' })
  type: MovementType

  /** Signed change of the quantity. */
  @ApiProperty({ example: '-2.000' })
  quantityDelta: string

  /** Purchase cost per unit of a receipt; `null` for outgoing movements. */
  @ApiProperty({ type: String, nullable: true, example: '7.25' })
  unitCost: string | null

  /** Time of posting or cancellation. */
  @ApiProperty()
  occurredAt: Date

  /** Movement this entry reverses, or `null` for an original movement. */
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reversalOfId: string | null

  /** Product that moved. */
  @ApiProperty({ type: ProductSummaryDto })
  product: ProductSummaryDto

  /** Document that caused the movement. */
  @ApiProperty({ type: MovementDocumentDto })
  document: MovementDocumentDto

  /** Line of that document. */
  @ApiProperty({ format: 'uuid' })
  documentLineId: string

  /**
   * Maps a stored movement to its public data.
   *
   * @param movement - Stored movement with its product and document.
   * @returns The public data of that movement.
   */
  static fromRecord(movement: MovementWithRelations): StockMovementDto {
    return Object.assign(new StockMovementDto(), {
      id: movement.id,
      type: movement.type,
      quantityDelta: toQuantity(movement.quantityDelta),
      unitCost: movement.unitCost ? toMoney(movement.unitCost) : null,
      occurredAt: movement.occurredAt,
      reversalOfId: movement.reversalOfId,
      product: ProductSummaryDto.fromRecord(movement.product),
      document: Object.assign(new MovementDocumentDto(), movement.document),
      documentLineId: movement.documentLineId,
    })
  }
}
