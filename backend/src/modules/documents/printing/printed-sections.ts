import { formatLocalDateTime, fromDateColumn } from '../../../common/calendar-dates'
import type { CompanyDetails } from '../../../common/types'
import { DocumentStatus } from '../../../generated/prisma/enums'
import type { StockDocumentModel } from '../state/stock-document.model'
import type { PdfCanvas } from './pdf-canvas'
import { PRINT_CAPTIONS } from './print-captions'

/**
 * Draws the header shared by every printed document: company, title, number and date, the time
 * of posting and, for a cancelled document, the cancellation banner. Also sets the file title
 * and the footer.
 *
 * @param canvas - The page to draw on.
 * @param document - The document to print.
 * @param company - Data of the company that runs the warehouse.
 */
export function writeDocumentHeader(
  canvas: PdfCanvas,
  document: StockDocumentModel,
  company: CompanyDetails,
): void {
  const { header, footer, titles } = PRINT_CAPTIONS
  const title = titles[document.type]
  canvas.describeDocument(
    `${title} ${document.number}`,
    `${footer.printed} ${formatLocalDateTime(new Date())}`,
    document.number,
  )
  canvas.writeText(company.name, { bold: true, size: 11 })
  canvas.writeText(company.address, { muted: true })
  canvas.addVerticalSpace(16)
  canvas.writeText(title, { bold: true, size: 15, align: 'center' })
  canvas.writeText(
    `${header.number} ${document.number} ${header.dated} ${fromDateColumn(document.documentDate)}`,
    { size: 10, align: 'center' },
  )
  if (document.postedAt) {
    canvas.writeText(`${header.posted} ${formatLocalDateTime(document.postedAt)}`, {
      align: 'center',
      muted: true,
    })
  }
  if (document.status === DocumentStatus.CANCELLED && document.cancelledAt) {
    canvas.addVerticalSpace(6)
    canvas.drawBanner(
      `${header.cancelledBanner} ${formatLocalDateTime(document.cancelledAt)} – ${header.cancelledNote}`,
    )
  }
  canvas.addVerticalSpace(14)
}

/**
 * Draws the party blocks of the document type in their order: the own company or the
 * counterparty with tax ID, address and phone.
 *
 * @param canvas - The page to draw on.
 * @param document - The document to print.
 * @param company - Data of the company that runs the warehouse.
 */
export function writeParties(
  canvas: PdfCanvas,
  document: StockDocumentModel,
  company: CompanyDetails,
): void {
  const { details } = PRINT_CAPTIONS
  for (const party of PRINT_CAPTIONS.parties[document.type]) {
    if (party.side === 'company') {
      canvas.writeLabeledText(party.caption, `${company.name}, ${company.address}`)
      continue
    }
    const counterparty = document.counterparty
    canvas.writeLabeledText(party.caption, counterparty?.name ?? details.notSpecified)
    const contactParts = [
      counterparty?.taxId ? `${details.taxId}: ${counterparty.taxId}` : null,
      counterparty?.address ? `${details.address}: ${counterparty.address}` : null,
      counterparty?.phone ? `${details.phone}: ${counterparty.phone}` : null,
    ].filter((part) => part !== null)
    if (contactParts.length > 0) {
      canvas.writeText(contactParts.join(' · '), { muted: true })
    }
    canvas.addVerticalSpace(3)
  }
}

/**
 * Draws the comment of the document, if it has one.
 *
 * @param canvas - The page to draw on.
 * @param document - The document to print.
 */
export function writeComment(canvas: PdfCanvas, document: StockDocumentModel): void {
  if (document.comment) {
    canvas.writeLabeledText(PRINT_CAPTIONS.details.comment, document.comment)
  }
}
