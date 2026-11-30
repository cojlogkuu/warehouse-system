import type { CompanyDetails } from '../../../common/types'
import { toQuantity } from '../../../common/validators'
import type { StockDocumentModel } from '../state/stock-document.model'
import { PdfCanvas, type TableColumn } from './pdf-canvas'
import { PdfFile } from './pdf-file'
import { PRINT_CAPTIONS } from './print-captions'
import type { PrintableDocumentBuilder } from './printable-document-builder'
import { writeComment, writeDocumentHeader, writeParties } from './printed-sections'

/**
 * Concrete builder of the Builder pattern: the write-off act. It names the warehouse and the
 * reason, lists the written-off quantities without prices and is signed by a commission and the
 * materially responsible person.
 */
export class WriteOffActPdfBuilder implements PrintableDocumentBuilder {
  private canvas = new PdfCanvas()
  private company: CompanyDetails = { name: '', address: '' }
  private documentNumber = ''

  /**
   * Starts a new, empty document.
   */
  reset(): void {
    this.canvas = new PdfCanvas()
    this.company = { name: '', address: '' }
    this.documentNumber = ''
  }

  /**
   * Draws the company, the title, number and date, and the status marks.
   *
   * @param document - The document to print.
   * @param company - Data of the company that runs the warehouse.
   */
  buildHeader(document: StockDocumentModel, company: CompanyDetails): void {
    this.company = company
    this.documentNumber = document.number
    writeDocumentHeader(this.canvas, document, company)
  }

  /**
   * Draws the warehouse, the reason of the write-off and the comment.
   *
   * @param document - The document to print.
   */
  buildParties(document: StockDocumentModel): void {
    const { details, writeOffReasons } = PRINT_CAPTIONS
    writeParties(this.canvas, document, this.company)
    this.canvas.writeLabeledText(
      details.reason,
      document.writeOffReason ? writeOffReasons[document.writeOffReason] : details.notSpecified,
    )
    writeComment(this.canvas, document)
    this.canvas.addVerticalSpace(10)
  }

  /**
   * Draws the written-off lines with their quantities.
   *
   * @param document - The document to print.
   */
  buildLineTable(document: StockDocumentModel): void {
    const { columns } = PRINT_CAPTIONS
    const lineNoColumn: TableColumn = { header: columns.lineNo, width: 28, align: 'right' }
    const skuColumn: TableColumn = { header: columns.sku, width: 100, align: 'left' }
    const unitColumn: TableColumn = { header: columns.unit, width: 50, align: 'left' }
    const quantityColumn: TableColumn = { header: columns.quantity, width: 76, align: 'right' }
    const fixedWidth =
      lineNoColumn.width + skuColumn.width + unitColumn.width + quantityColumn.width
    this.canvas.startTable([
      lineNoColumn,
      skuColumn,
      { header: columns.product, width: this.canvas.contentWidth - fixedWidth, align: 'left' },
      unitColumn,
      quantityColumn,
    ])
    for (const line of document.lines) {
      this.canvas.drawTableRow([
        line.lineNo.toString(),
        line.sku,
        line.productName,
        line.unitCode,
        toQuantity(line.quantity),
      ])
    }
  }

  /**
   * Draws the number of positions.
   *
   * @param document - The document to print.
   */
  buildTotals(document: StockDocumentModel): void {
    this.canvas.addVerticalSpace(8)
    this.canvas.writeText(
      `${PRINT_CAPTIONS.totals.positions}: ${document.lines.length.toString()}`,
      { bold: true, align: 'right' },
    )
  }

  /**
   * Draws the signature lines of the commission and of the materially responsible person.
   *
   * @param document - The document to print.
   */
  buildSignatures(document: StockDocumentModel): void {
    const { signatures } = PRINT_CAPTIONS
    this.canvas.addVerticalSpace(24)
    this.canvas.ensureSpace(140)
    this.canvas.writeText(`${signatures.commission}:`, { bold: true })
    this.canvas.addVerticalSpace(8)
    this.canvas.drawSignatureBlocks(
      [signatures.chairperson, signatures.member, signatures.member, signatures.responsiblePerson],
      [signatures.signature, signatures.fullName],
    )
  }

  /**
   * Finishes the document.
   *
   * @returns The PDF file named after the document number.
   */
  async getResult(): Promise<PdfFile> {
    return new PdfFile(`${this.documentNumber || 'document'}.pdf`, await this.canvas.toBuffer())
  }
}
