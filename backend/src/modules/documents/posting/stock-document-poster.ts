import type { Prisma, StockMovement } from '../../../generated/prisma/client'
import type { CounterpartyType, MovementType } from '../../../generated/prisma/enums'
import { toQuantity } from '../../../common/validators'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import type { StockLedgerService } from '../../stock/stock-ledger.service'
import { type StockLevelService, sumDeltasByProduct } from '../../stock/stock-level.service'
import type { NewStockMovement, ProductStock } from '../../stock/stock.types'
import { DocumentValidationException, InsufficientStockException } from '../documents.exceptions'
import type { DocumentLineData } from '../documents.types'
import type { StockDocumentModel } from '../state/stock-document.model'

/**
 * Checks the counterparty of a document at posting time: the draft may be days old, and the
 * counterparty may have been deactivated or changed its type since.
 *
 * @param document - The document to post.
 * @param allowedTypes - Counterparty types the document type accepts.
 * @throws DocumentValidationException if the counterparty is missing, inactive or of a wrong type.
 */
export function assertCounterpartyAllowed(
  document: StockDocumentModel,
  allowedTypes: CounterpartyType[],
): void {
  const { counterparty } = document
  if (!counterparty) {
    throw new DocumentValidationException(
      `Document ${document.number} needs a counterparty before it can be posted`,
    )
  }
  if (!counterparty.isActive) {
    throw new DocumentValidationException(`The counterparty "${counterparty.name}" is inactive`)
  }
  if (!allowedTypes.includes(counterparty.type)) {
    throw new DocumentValidationException(
      `The counterparty must be of type ${allowedTypes.join(' or ')}`,
    )
  }
}

/**
 * Abstract class of the Template Method pattern: the fixed algorithm of posting and of
 * cancelling a document. Subclasses supply the steps that depend on the document type.
 */
export abstract class StockDocumentPoster {
  /**
   * Creates the poster.
   *
   * @param ledger - The stock ledger.
   * @param levels - The cached stock levels and their row locks.
   */
  constructor(
    protected readonly ledger: StockLedgerService,
    protected readonly levels: StockLevelService,
  ) {}

  /**
   * Template method of posting: check the document, lock its products, build the movements,
   * check the stock if the type requires it, write the ledger and the cached quantities.
   *
   * @param document - The draft to post.
   * @param transaction - Transaction that holds the lock of the document row.
   * @param occurredAt - Time of the posting.
   * @returns One stock change per product.
   * @throws DocumentValidationException if the document is incomplete.
   * @throws InsufficientStockException if a product does not have enough stock.
   */
  async post(
    document: StockDocumentModel,
    transaction: Prisma.TransactionClient,
    occurredAt: Date,
  ): Promise<StockChangedEvent[]> {
    this.assertHasLines(document)
    this.validateHeader(document)
    const locked = await this.lockProducts(
      document.lines.map((line) => line.productId),
      transaction,
    )
    const movements = this.buildMovements(document, occurredAt)
    if (this.requiresAvailableStock()) {
      this.checkAvailability(sumDeltasByProduct(movements), locked)
    }
    const written = await this.ledger.appendMovements(movements, transaction)
    return this.levels.applyMovements(written, locked, document.id, transaction)
  }

  /**
   * Template method of cancelling: lock the products, build one reversing movement per
   * original movement, check that no quantity becomes negative, write the ledger and the
   * cached quantities. The quantities come from the ledger, not from the lines.
   *
   * @param document - The posted document to cancel.
   * @param transaction - Transaction that holds the lock of the document row.
   * @param occurredAt - Time of the cancellation.
   * @returns One stock change per product.
   * @throws InsufficientStockException if a product would get a negative stock.
   */
  async reverse(
    document: StockDocumentModel,
    transaction: Prisma.TransactionClient,
    occurredAt: Date,
  ): Promise<StockChangedEvent[]> {
    const original = (await this.ledger.findByDocument(document.id, transaction)).filter(
      (movement) => movement.reversalOfId === null,
    )
    const locked = await this.lockProducts(
      original.map((movement) => movement.productId),
      transaction,
    )
    const reversals = this.buildReversals(original, occurredAt)
    this.checkAvailability(sumDeltasByProduct(reversals), locked)
    const written = await this.ledger.appendMovements(reversals, transaction)
    return this.levels.applyMovements(written, locked, document.id, transaction)
  }

  /**
   * Checks the header fields the document type requires for posting.
   *
   * @param document - The document to post.
   * @throws DocumentValidationException if a required value is missing or unusable.
   */
  protected abstract validateHeader(document: StockDocumentModel): void

  /**
   * Returns the kind of movement the document type writes.
   *
   * @returns The movement type.
   */
  protected abstract movementType(): MovementType

  /**
   * Returns the signed quantity change of a line: positive for incoming stock.
   *
   * @param line - A line of the document.
   * @returns The quantity change.
   */
  protected abstract signedQuantity(line: DocumentLineData): Prisma.Decimal

  /**
   * Returns the purchase cost per unit a line brings into stock.
   *
   * @param line - A line of the document.
   * @returns The cost, or `null` for outgoing stock.
   */
  protected abstract unitCost(line: DocumentLineData): Prisma.Decimal | null

  /**
   * Hook: tells whether posting must check the available stock. Incoming documents do not.
   *
   * @returns `false` unless a subclass overrides it.
   */
  protected requiresAvailableStock(): boolean {
    return false
  }

  /**
   * Checks that the document has at least one line.
   *
   * @param document - The document to post.
   * @throws DocumentValidationException if it has none.
   */
  private assertHasLines(document: StockDocumentModel): void {
    if (document.lines.length === 0) {
      throw new DocumentValidationException(`Document ${document.number} has no lines`)
    }
  }

  /**
   * Locks the rows of the products, ordered by identifier.
   *
   * @param productIds - Products of the document; duplicates are allowed.
   * @param transaction - Transaction of the posting or cancellation.
   * @returns The stock of every product as read under its lock.
   */
  private lockProducts(
    productIds: string[],
    transaction: Prisma.TransactionClient,
  ): Promise<Map<string, ProductStock>> {
    return this.levels.lockProducts(productIds, transaction)
  }

  /**
   * Checks that no product ends with a negative stock.
   *
   * @param deltas - Total quantity change per product.
   * @param locked - Stock of the products as read under their locks.
   * @throws InsufficientStockException naming the first product that lacks stock.
   */
  private checkAvailability(
    deltas: Map<string, Prisma.Decimal>,
    locked: Map<string, ProductStock>,
  ): void {
    for (const [productId, quantityDelta] of deltas) {
      const stock = locked.get(productId)
      if (stock?.quantity.plus(quantityDelta).isNegative()) {
        throw new InsufficientStockException(
          `Insufficient stock of ${stock.sku} "${stock.name}": available ` +
            `${toQuantity(stock.quantity)}, required ${toQuantity(quantityDelta.negated())}`,
        )
      }
    }
  }

  /**
   * Builds one movement per line.
   *
   * @param document - The document to post.
   * @param occurredAt - Time of the posting.
   * @returns The movements to write.
   */
  private buildMovements(document: StockDocumentModel, occurredAt: Date): NewStockMovement[] {
    return document.lines.map((line) => ({
      productId: line.productId,
      documentId: document.id,
      documentLineId: line.lineId,
      type: this.movementType(),
      quantityDelta: this.signedQuantity(line),
      unitCost: this.unitCost(line),
      occurredAt,
      reversalOfId: null,
    }))
  }

  /**
   * Builds the reversal of each original movement: the same product, line, kind and cost, the
   * opposite quantity. The cost of a reversed receipt tells the valuation which layer to
   * reduce; a reversed outgoing movement restores the layers that movement consumed.
   *
   * @param original - The original movements of the document.
   * @param occurredAt - Time of the cancellation.
   * @returns The reversing movements to write.
   */
  private buildReversals(original: StockMovement[], occurredAt: Date): NewStockMovement[] {
    return original.map((movement) => ({
      productId: movement.productId,
      documentId: movement.documentId,
      documentLineId: movement.documentLineId,
      type: movement.type,
      quantityDelta: movement.quantityDelta.negated(),
      unitCost: movement.unitCost,
      occurredAt,
      reversalOfId: movement.id,
    }))
  }
}
