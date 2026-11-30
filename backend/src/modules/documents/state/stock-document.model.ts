import { type Counterparty, Prisma } from '../../../generated/prisma/client'
import type { DocumentStatus, DocumentType, WriteOffReason } from '../../../generated/prisma/enums'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import type { DocumentLineData, DocumentWithLines } from '../documents.types'
import { CancelledState } from './cancelled-state'
import type { DocumentActionContext, DocumentState } from './document-state'
import { DraftState } from './draft-state'
import { PostedState } from './posted-state'

/** The state object for each stored status. */
const STATE_FACTORIES: Record<DocumentStatus, () => DocumentState> = {
  DRAFT: () => new DraftState(),
  POSTED: () => new PostedState(),
  CANCELLED: () => new CancelledState(),
}

/**
 * Computes the amount of a line, rounded to cents as printed.
 *
 * @param quantity - Quantity of the line.
 * @param unitPrice - Price per unit, if the line has one.
 * @returns The amount, or `null` for a line without a price.
 */
export function lineAmount(
  quantity: Prisma.Decimal,
  unitPrice: Prisma.Decimal | null,
): Prisma.Decimal | null {
  return unitPrice ? quantity.times(unitPrice).toDecimalPlaces(2) : null
}

/**
 * Context of the State pattern: a stock document whose behaviour depends on its status. It
 * delegates every lifecycle action to its current state object.
 */
export class StockDocumentModel {
  /** Identifier. */
  readonly id: string
  /** Number such as `RCP-2026-000001`. */
  readonly number: string
  /** Kind of the document. */
  readonly type: DocumentType
  /** Informational date printed on the document (midnight UTC of the calendar day). */
  readonly documentDate: Date
  /** Supplier or customer; none for a write-off. */
  readonly counterparty: Counterparty | null
  /** Reason of a write-off. */
  readonly writeOffReason: WriteOffReason | null
  /** Free text of the document, printed on it. */
  readonly comment: string | null
  /** Lines in their order. */
  readonly lines: DocumentLineData[]
  /** User who posted the document; changed only by `markPosted`. */
  postedById: string | null
  /** Time of the posting; changed only by `markPosted`. */
  postedAt: Date | null
  /** User who cancelled the document; changed only by `markCancelled`. */
  cancelledById: string | null
  /** Time of the cancellation; changed only by `markCancelled`. */
  cancelledAt: Date | null

  /**
   * Creates the model of a stored document.
   *
   * @param record - Stored document with its lines.
   * @param state - State object of its status.
   */
  private constructor(
    record: DocumentWithLines,
    private state: DocumentState,
  ) {
    this.id = record.id
    this.number = record.number
    this.type = record.type
    this.documentDate = record.documentDate
    this.counterparty = record.counterparty
    this.writeOffReason = record.writeOffReason
    this.comment = record.comment
    this.lines = record.lines.map((line) => ({
      lineId: line.id,
      lineNo: line.lineNo,
      productId: line.productId,
      sku: line.product.sku,
      productName: line.product.name,
      unitCode: line.product.unit.code,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
    }))
    this.postedById = record.postedById
    this.postedAt = record.postedAt
    this.cancelledById = record.cancelledById
    this.cancelledAt = record.cancelledAt
  }

  /**
   * Builds the model of a stored document in the state of its status.
   *
   * @param record - Stored document with its lines.
   * @returns The model.
   */
  static fromRecord(record: DocumentWithLines): StockDocumentModel {
    return new StockDocumentModel(record, STATE_FACTORIES[record.status]())
  }

  /**
   * Returns the current status.
   *
   * @returns The status of the current state.
   */
  get status(): DocumentStatus {
    return this.state.status
  }

  /**
   * Posts the document if its state allows it.
   *
   * @param context - Handler, transaction, user and time of the posting.
   * @returns The stock changes, to be published after the commit.
   * @throws InvalidDocumentTransitionException if the document is not a draft.
   */
  post(context: DocumentActionContext): Promise<StockChangedEvent[]> {
    return this.state.post(this, context)
  }

  /**
   * Cancels the document if its state allows it.
   *
   * @param context - Handler, transaction, user and time of the cancellation.
   * @returns The stock changes, to be published after the commit.
   * @throws InvalidDocumentTransitionException if the document is not posted.
   */
  cancel(context: DocumentActionContext): Promise<StockChangedEvent[]> {
    return this.state.cancel(this, context)
  }

  /**
   * Checks that the document may be edited.
   *
   * @throws InvalidDocumentTransitionException if the document is not a draft.
   */
  assertEditable(): void {
    this.state.edit(this)
  }

  /**
   * Checks that the document may be deleted.
   *
   * @throws InvalidDocumentTransitionException if the document is not a draft.
   */
  assertDeletable(): void {
    this.state.discard(this)
  }

  /**
   * Checks that the document may be printed.
   *
   * @throws InvalidDocumentTransitionException if the document is a draft.
   */
  assertPrintable(): void {
    this.state.print(this)
  }

  /**
   * Computes the total of the line amounts (lines without a price count as 0).
   *
   * @returns The total, rounded to cents.
   */
  totalAmount(): Prisma.Decimal {
    return this.lines.reduce(
      (total, line) => total.plus(lineAmount(line.quantity, line.unitPrice) ?? 0),
      new Prisma.Decimal(0),
    )
  }

  /**
   * Switches to another state; called by the states only.
   *
   * @param state - The new state.
   */
  transitionTo(state: DocumentState): void {
    this.state = state
  }

  /**
   * Records who posted the document and when; called by the states only.
   *
   * @param userId - User who posts.
   * @param postedAt - Time of the posting.
   */
  markPosted(userId: string, postedAt: Date): void {
    this.postedById = userId
    this.postedAt = postedAt
  }

  /**
   * Records who cancelled the document and when; called by the states only.
   *
   * @param userId - User who cancels.
   * @param cancelledAt - Time of the cancellation.
   */
  markCancelled(userId: string, cancelledAt: Date): void {
    this.cancelledById = userId
    this.cancelledAt = cancelledAt
  }
}
