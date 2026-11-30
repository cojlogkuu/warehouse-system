/** Media type of every printed document. */
const PDF_CONTENT_TYPE = 'application/pdf'

/**
 * Product of the Builder pattern: a finished printable document, ready to be sent.
 */
export class PdfFile {
  /** Media type of the content, always `application/pdf`. */
  readonly contentType = PDF_CONTENT_TYPE

  /**
   * Creates the file.
   *
   * @param fileName - Name the file is offered under, such as `RCP-2026-000001.pdf`.
   * @param content - Bytes of the PDF document.
   */
  constructor(
    readonly fileName: string,
    readonly content: Buffer,
  ) {}
}
