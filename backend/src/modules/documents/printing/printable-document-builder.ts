import type { CompanyDetails } from '../../../common/types'
import type { StockDocumentModel } from '../state/stock-document.model'
import type { PdfFile } from './pdf-file'

/**
 * Builder of the Builder pattern: the construction steps of a printed document. The director
 * calls them in a fixed order; each concrete builder decides what a step draws.
 */
export interface PrintableDocumentBuilder {
  /**
   * Starts a new, empty document.
   */
  reset(): void

  /**
   * Draws the company, the title, number and date, and the status marks.
   *
   * @param document - The document to print.
   * @param company - Data of the company that runs the warehouse.
   */
  buildHeader(document: StockDocumentModel, company: CompanyDetails): void

  /**
   * Draws the parties of the document (supplier, customer, warehouse) and its details.
   *
   * @param document - The document to print.
   */
  buildParties(document: StockDocumentModel): void

  /**
   * Draws the table of the document lines.
   *
   * @param document - The document to print.
   */
  buildLineTable(document: StockDocumentModel): void

  /**
   * Draws the totals below the table.
   *
   * @param document - The document to print.
   */
  buildTotals(document: StockDocumentModel): void

  /**
   * Draws the signature block.
   *
   * @param document - The document to print.
   */
  buildSignatures(document: StockDocumentModel): void

  /**
   * Finishes the document.
   *
   * @returns The printed file.
   */
  getResult(): Promise<PdfFile>
}
