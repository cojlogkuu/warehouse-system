import { Injectable } from '@nestjs/common'
import type { CompanyDetails } from '../../../common/types'
import type { StockDocumentModel } from '../state/stock-document.model'
import type { PdfFile } from './pdf-file'
import type { PrintableDocumentBuilder } from './printable-document-builder'

/**
 * Director of the Builder pattern: the one fixed order of the construction steps, the same for
 * every kind of printed document.
 */
@Injectable()
export class PrintableDocumentDirector {
  /**
   * Prints a document with a builder: reset, header, parties, line table, totals, signatures,
   * result.
   *
   * @param builder - Builder of the wanted representation.
   * @param document - The document to print.
   * @param company - Data of the company that runs the warehouse.
   * @returns The printed file.
   */
  construct(
    builder: PrintableDocumentBuilder,
    document: StockDocumentModel,
    company: CompanyDetails,
  ): Promise<PdfFile> {
    builder.reset()
    builder.buildHeader(document, company)
    builder.buildParties(document)
    builder.buildLineTable(document)
    builder.buildTotals(document)
    builder.buildSignatures(document)
    return builder.getResult()
  }
}
