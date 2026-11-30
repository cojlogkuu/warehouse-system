import {
  BadRequestException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common'

/**
 * The current state of a document does not allow the requested action (HTTP 409).
 */
export class InvalidDocumentTransitionException extends ConflictException {}

/**
 * Posting or cancelling would make the stock of a product negative (HTTP 422).
 */
export class InsufficientStockException extends UnprocessableEntityException {}

/**
 * A document is not complete enough to be posted (HTTP 400).
 */
export class DocumentValidationException extends BadRequestException {}
