import { DocumentStatus } from '../../../generated/prisma/enums'
import { DocumentState } from './document-state'
import type { StockDocumentModel } from './stock-document.model'

/**
 * Concrete state CANCELLED: the document and its reversed movements are history; it can only be
 * printed (with a cancellation mark), every other action is rejected.
 */
export class CancelledState extends DocumentState {
  /** Status this state stands for. */
  readonly status: DocumentStatus = DocumentStatus.CANCELLED

  /**
   * Allows printing: the copy carries the cancellation mark, for the archive.
   *
   * @param document - The document.
   */
  override print(document: StockDocumentModel): void {
    // Allowed: nothing to check
  }
}
