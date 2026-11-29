import { Injectable } from '@nestjs/common'
import type { Prisma, StockMovement } from '../../generated/prisma/client'
import type { MovementWithRelations } from './stock.dto'
import type { MovementFilter, NewStockMovement } from './stock.types'
import { type MovementPage, StockMovementsRepository } from './stock-movements.repository'

/**
 * The stock ledger, source of truth of all quantities. Entries are only appended: a cancelled
 * document is undone by reversing entries.
 */
@Injectable()
export class StockLedgerService {
  /**
   * Creates the service.
   *
   * @param movements - Data access for the ledger.
   */
  constructor(private readonly movements: StockMovementsRepository) {}

  /**
   * Appends movements inside the transaction that also changes the cached quantities.
   *
   * @param movements - Movements to write.
   * @param transaction - Transaction of the posting or cancellation.
   * @returns The written movements.
   */
  appendMovements(
    movements: NewStockMovement[],
    transaction: Prisma.TransactionClient,
  ): Promise<StockMovement[]> {
    return this.movements.createMany(movements, transaction)
  }

  /**
   * Reads the movements of a document, oldest first.
   *
   * @param documentId - Identifier of the document.
   * @param transaction - Transaction of the cancellation.
   * @returns The movements.
   */
  findByDocument(
    documentId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<StockMovement[]> {
    return this.movements.findByDocument(documentId, transaction)
  }

  /**
   * Reads one page of the movement history.
   *
   * @param filter - Conditions the movements must meet.
   * @param page - Order and position of the page.
   * @returns The movements of the page and the total number of matches.
   */
  listMovements(
    filter: MovementFilter,
    page: MovementPage,
  ): Promise<[MovementWithRelations[], number]> {
    return this.movements.findPage(filter, page)
  }
}
