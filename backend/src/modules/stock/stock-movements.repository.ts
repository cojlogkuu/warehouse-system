import { Injectable } from '@nestjs/common'
import type { SortOrder } from '../../common/pagination.dto'
import type { Prisma, StockMovement } from '../../generated/prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { escapeLikePattern } from '../../prisma/prisma.utils'
import type { LevelWithRelations, MovementWithRelations } from './stock.dto'
import type { LedgerFilter, MovementFilter, NewStockMovement } from './stock.types'

/** Columns of a movement that the valuation needs. */
const ENTRY_COLUMNS = {
  id: true,
  productId: true,
  type: true,
  quantityDelta: true,
  unitCost: true,
  occurredAt: true,
  reversalOfId: true,
} as const

/** A movement read for the valuation. */
export type EntryRow = Prisma.StockMovementGetPayload<{ select: typeof ENTRY_COLUMNS }>

/** Sum of the quantity deltas of one product. */
export interface QuantitySum {
  /** Identifier of the product. */
  productId: string
  /** Sum of its deltas; `null` if Prisma found nothing to add. */
  quantity: Prisma.Decimal | null
}

/**
 * Builds the product conditions of a ledger filter.
 *
 * @param filter - Conditions of the report.
 * @returns The conditions on the product.
 */
function toProductWhere(filter: LedgerFilter): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {
    id: filter.productIds ? { in: filter.productIds } : undefined,
    categoryId: filter.categoryId,
  }
  if (filter.search) {
    const contains = escapeLikePattern(filter.search)
    where.OR = [
      { name: { contains, mode: 'insensitive' } },
      { sku: { contains, mode: 'insensitive' } },
    ]
  }
  return where
}

/** Records loaded together with a movement of the list. */
const RELATIONS = {
  product: { select: { id: true, sku: true, name: true } },
  document: { select: { id: true, number: true, type: true } },
} as const

/** Order and position of a page of movements or of report rows. */
export interface MovementPage {
  /** Number of the page, starting with 1. */
  page: number
  /** Number of movements per page. */
  pageSize: number
  /** Direction of the time order. */
  sortOrder: SortOrder
}

/**
 * Data access for the `StockMovement` entity, the append-only stock ledger.
 */
@Injectable()
export class StockMovementsRepository {
  /**
   * Creates the repository.
   *
   * @param prisma - Database client.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Appends movements to the ledger.
   *
   * @param data - Movements to write.
   * @param transaction - Transaction of the posting or cancellation.
   * @returns The written movements.
   */
  createMany(
    data: NewStockMovement[],
    transaction: Prisma.TransactionClient,
  ): Promise<StockMovement[]> {
    return transaction.stockMovement.createManyAndReturn({ data })
  }

  /**
   * Reads all movements of a document in ledger order.
   *
   * @param documentId - Identifier of the document.
   * @param transaction - Transaction of the cancellation.
   * @returns The movements, oldest first.
   */
  findByDocument(
    documentId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<StockMovement[]> {
    return transaction.stockMovement.findMany({
      where: { documentId },
      orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    })
  }

  /**
   * Reads the movements of the matching products in ledger order: by product, then time, then
   * identifier (UUID v7, time-ordered).
   *
   * @param filter - Products and period of the report.
   * @returns The movements with the columns the valuation needs.
   */
  findEntries(filter: LedgerFilter): Promise<EntryRow[]> {
    return this.prisma.stockMovement.findMany({
      where: {
        occurredAt: { gte: filter.occurredFrom, lt: filter.occurredBefore },
        product: toProductWhere(filter),
      },
      select: ENTRY_COLUMNS,
      orderBy: [{ productId: 'asc' }, { occurredAt: 'asc' }, { id: 'asc' }],
    })
  }

  /**
   * Adds up the quantity deltas per product before a moment, in one aggregate query.
   *
   * @param asOf - Movements before this moment count.
   * @param filter - Products of the report.
   * @returns One sum per product that has movements.
   */
  async sumQuantities(asOf: Date, filter: LedgerFilter): Promise<QuantitySum[]> {
    const sums = await this.prisma.stockMovement.groupBy({
      by: ['productId'],
      where: {
        occurredAt: { gte: filter.occurredFrom, lt: asOf },
        product: toProductWhere(filter),
      },
      _sum: { quantityDelta: true },
    })
    return sums.map((sum) => ({ productId: sum.productId, quantity: sum._sum.quantityDelta }))
  }

  /**
   * Reads one page of the products that have at least one movement before the end of the
   * filter and counts all of them, both from one snapshot.
   *
   * @param filter - Products and end of the report.
   * @param page - Position of the page and direction of the name order.
   * @returns The products of the page with category and unit, and the number of matches.
   */
  findProductPage(
    filter: LedgerFilter,
    { page, pageSize, sortOrder }: MovementPage,
  ): Promise<[LevelWithRelations[], number]> {
    const where: Prisma.ProductWhereInput = {
      ...toProductWhere(filter),
      movements: { some: { occurredAt: { lt: filter.occurredBefore } } },
    }
    return this.prisma.$transaction(
      [
        this.prisma.product.findMany({
          where,
          orderBy: [{ name: sortOrder }, { id: sortOrder }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: { category: true, unit: true },
        }),
        this.prisma.product.count({ where }),
      ],
      { isolationLevel: 'RepeatableRead' },
    )
  }

  /**
   * Reads one page of movements and counts all matching ones, both from one snapshot.
   *
   * @param filter - Conditions the movements must meet.
   * @param page - Order and position of the page.
   * @returns The movements of the page and the total number of matches.
   */
  findPage(
    filter: MovementFilter,
    { page, pageSize, sortOrder }: MovementPage,
  ): Promise<[MovementWithRelations[], number]> {
    const where: Prisma.StockMovementWhereInput = {
      productId: filter.productId,
      type: filter.type,
      documentId: filter.documentId,
      occurredAt: { gte: filter.occurredFrom, lt: filter.occurredBefore },
    }
    return this.prisma.$transaction(
      [
        this.prisma.stockMovement.findMany({
          where,
          // The identifier is time-ordered (UUID v7) and breaks ties
          orderBy: [{ occurredAt: sortOrder }, { id: sortOrder }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: RELATIONS,
        }),
        this.prisma.stockMovement.count({ where }),
      ],
      { isolationLevel: 'RepeatableRead' },
    )
  }
}
