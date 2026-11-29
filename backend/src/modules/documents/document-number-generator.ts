import { Injectable } from '@nestjs/common'
import type { Prisma } from '../../generated/prisma/client'
import type { DocumentType } from '../../generated/prisma/enums'

/** Number of digits of the sequence part of a document number. */
const SEQUENCE_DIGITS = 6

/**
 * Hands out document numbers such as `RCP-2026-000001`: one sequence per document type and
 * year, kept in the `document_counters` table.
 */
@Injectable()
export class DocumentNumberGenerator {
  /**
   * Takes the next number of a sequence. The counter row stays locked until the transaction
   * ends, so concurrent drafts get consecutive numbers, and a rolled-back draft gives its number
   * back.
   *
   * @param type - Document type of the sequence.
   * @param prefix - Prefix of the numbers of that type.
   * @param year - Year of the sequence.
   * @param transaction - Transaction that inserts the document.
   * @returns The new number.
   * @throws Error if the database returns no counter.
   */
  async nextNumber(
    type: DocumentType,
    prefix: string,
    year: number,
    transaction: Prisma.TransactionClient,
  ): Promise<string> {
    const counters = await transaction.$queryRaw<{ lastValue: number }[]>`
      INSERT INTO document_counters (type, year, last_value)
      VALUES (${type}::document_type, ${year}, 1)
      ON CONFLICT (type, year) DO UPDATE SET last_value = document_counters.last_value + 1
      RETURNING last_value AS "lastValue"`
    const counter = counters.at(0)
    if (!counter) {
      throw new Error(`The document counter of ${type} ${year.toString()} was not returned`)
    }
    const sequence = counter.lastValue.toString().padStart(SEQUENCE_DIGITS, '0')
    return `${prefix}-${year.toString()}-${sequence}`
  }
}
