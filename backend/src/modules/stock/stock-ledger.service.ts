import { Injectable } from '@nestjs/common'
import { Prisma, type StockMovement } from '../../generated/prisma/client'
import type { LevelWithRelations, MovementWithRelations } from './stock.dto'
import type { LedgerEntry, LedgerFilter, MovementFilter, NewStockMovement } from './stock.types'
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
   * Reads the ledger entries of the matching products in one ordered query and groups them by
   * product. Each list is in ledger order (time, then identifier).
   *
   * @param filter - Products and period of the report.
   * @returns The entries per product identifier; products without entries are absent.
   */
  async getEntriesByProduct(filter: LedgerFilter): Promise<Map<string, LedgerEntry[]>> {
    const rows = await this.movements.findEntries(filter)
    const entriesByProduct = new Map<string, LedgerEntry[]>()
    for (const row of rows) {
      const entry: LedgerEntry = {
        movementId: row.id,
        productId: row.productId,
        type: row.type,
        quantityDelta: row.quantityDelta,
        unitCost: row.unitCost,
        occurredAt: row.occurredAt,
        reversalOfId: row.reversalOfId,
      }
      const productEntries = entriesByProduct.get(row.productId)
      if (productEntries) {
        productEntries.push(entry)
      } else {
        entriesByProduct.set(row.productId, [entry])
      }
    }
    return entriesByProduct
  }

  /**
   * Computes the quantity of each matching product at a moment from the ledger, in one aggregate
   * query: the sum of the deltas of all entries before that moment.
   *
   * @param asOf - The moment; entries before it count.
   * @param filter - Products of the report (its period start, if any, is applied too).
   * @returns The quantity per product identifier; products without entries are absent.
   */
  async quantitiesAsOf(asOf: Date, filter: LedgerFilter): Promise<Map<string, Prisma.Decimal>> {
    const sums = await this.movements.sumQuantities(asOf, filter)
    return new Map(sums.map((sum) => [sum.productId, sum.quantity ?? new Prisma.Decimal(0)]))
  }

  /**
   * Reads one page of the products that appear in the ledger before the end of the filter.
   *
   * @param filter - Products and end of the report.
   * @param page - Position of the page and direction of the name order.
   * @returns The products of the page with category and unit, and the number of matches.
   */
  listLedgerProducts(
    filter: LedgerFilter,
    page: MovementPage,
  ): Promise<[LevelWithRelations[], number]> {
    return this.movements.findProductPage(filter, page)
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
