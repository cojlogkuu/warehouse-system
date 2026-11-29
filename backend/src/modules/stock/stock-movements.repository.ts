import { Injectable } from '@nestjs/common'
import type { SortOrder } from '../../common/pagination.dto'
import type { Prisma, StockMovement } from '../../generated/prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import type { MovementWithRelations } from './stock.dto'
import type { MovementFilter, NewStockMovement } from './stock.types'

/** Records loaded together with a movement of the list. */
const RELATIONS = {
  product: { select: { id: true, sku: true, name: true } },
  document: { select: { id: true, number: true, type: true } },
} as const

/** Order and position of a page of movements. */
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
