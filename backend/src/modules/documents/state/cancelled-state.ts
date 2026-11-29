import { DocumentStatus } from '../../../generated/prisma/enums'
import { DocumentState } from './document-state'

/**
 * Concrete state CANCELLED: the document and its reversed movements are history; every action
 * is rejected.
 */
export class CancelledState extends DocumentState {
  /** Status this state stands for. */
  readonly status: DocumentStatus = DocumentStatus.CANCELLED
}
