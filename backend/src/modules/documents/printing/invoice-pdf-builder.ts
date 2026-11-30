import type { CompanyDetails } from '../../../common/types'
import { toMoney, toQuantity } from '../../../common/validators'
import { lineAmount, type StockDocumentModel } from '../state/stock-document.model'
import { PdfCanvas, type TableColumn } from './pdf-canvas'
import { PdfFile } from './pdf-file'
import { PRINT_CAPTIONS } from './print-captions'
import type { PrintableDocumentBuilder } from './printable-document-builder'
import { writeComment, writeDocumentHeader, writeParties } from './printed-sections'

/**
 * Concrete builder of the Builder pattern: the invoice (waybill) representation, used for
 * receipts (goods receipt note) and shipments. Lines carry prices and amounts; the totals show
 * the total amount; the signatures are those of the releasing and the receiving person.
 */
export class InvoicePdfBuilder implements PrintableDocumentBuilder {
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
   * Draws supplier and recipient (receipt) or supplier and customer (shipment), then the comment.
   *
   * @param document - The document to print.
   */
  buildParties(document: StockDocumentModel): void {
    writeParties(this.canvas, document, this.company)
    writeComment(this.canvas, document)
    this.canvas.addVerticalSpace(10)
  }

  /**
   * Draws the lines with quantity, unit price and amount.
   *
   * @param document - The document to print.
   */
  buildLineTable(document: StockDocumentModel): void {
    const { columns } = PRINT_CAPTIONS
    const fixedColumns: TableColumn[] = [
      { header: columns.lineNo, width: 28, align: 'right' },
      { header: columns.sku, width: 82, align: 'left' },
      { header: columns.unit, width: 38, align: 'left' },
      { header: columns.quantity, width: 64, align: 'right' },
      { header: columns.unitPrice, width: 64, align: 'right' },
      { header: columns.amount, width: 72, align: 'right' },
    ]
    const fixedWidth = fixedColumns.reduce((total, column) => total + column.width, 0)
    const productColumn: TableColumn = {
      header: columns.product,
      width: this.canvas.contentWidth - fixedWidth,
      align: 'left',
    }
    this.canvas.startTable([...fixedColumns.slice(0, 2), productColumn, ...fixedColumns.slice(2)])
    for (const line of document.lines) {
      const amount = lineAmount(line.quantity, line.unitPrice)
      this.canvas.drawTableRow([
        line.lineNo.toString(),
        line.sku,
        line.productName,
        line.unitCode,
        toQuantity(line.quantity),
        line.unitPrice ? toMoney(line.unitPrice) : '',
        amount ? toMoney(amount) : '',
      ])
    }
  }

  /**
   * Draws the number of positions and the total amount.
   *
   * @param document - The document to print.
   */
  buildTotals(document: StockDocumentModel): void {
    const { totals } = PRINT_CAPTIONS
    this.canvas.addVerticalSpace(8)
    this.canvas.writeText(`${totals.positions}: ${document.lines.length.toString()}`, {
      align: 'right',
    })
    this.canvas.writeText(`${totals.totalAmount}: ${toMoney(document.totalAmount())}`, {
      bold: true,
      size: 11,
      align: 'right',
    })
  }

  /**
   * Draws the signature lines of the person who releases and the person who receives the goods.
   *
   * @param document - The document to print.
   */
  buildSignatures(document: StockDocumentModel): void {
    const { signatures } = PRINT_CAPTIONS
    this.canvas.addVerticalSpace(28)
    this.canvas.drawSignatureBlocks(
      [signatures.releasedBy, signatures.receivedBy],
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
