import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import PDFDocument from 'pdfkit'
import { PRINT_CAPTIONS } from './print-captions'

/**
 * Folder of the shipped fonts (`backend/assets/fonts`). The compiled file lies in
 * `dist/modules/documents/printing`, the source in `src/modules/documents/printing`: both are
 * four levels below `backend`.
 */
const FONT_DIRECTORY = join(__dirname, '..', '..', '..', '..', 'assets', 'fonts')

/** Name under which the regular font is registered. */
const REGULAR_FONT = 'regular'

/** Name under which the bold font is registered. */
const BOLD_FONT = 'bold'

/** Margin around the page content, in points. */
const PAGE_MARGIN = 40

/** Space kept free above the bottom margin for the footer, in points. */
const FOOTER_SPACE = 20

/** Inner space of a table cell, in points. */
const CELL_PADDING = 4

/** Font size of ordinary text. */
const BODY_SIZE = 9

/** Font size of the footer and of the captions under signature lines. */
const SMALL_SIZE = 7

/** Height of one signature block, in points. */
const SIGNATURE_HEIGHT = 56

/** Gap between the two columns of signature blocks, in points. */
const SIGNATURE_GAP = 30

/** Colours used on the page. */
const COLORS = {
  text: '#000000',
  muted: '#555555',
  banner: '#C62828',
  bannerText: '#FFFFFF',
  headerFill: '#E6E6E6',
  border: '#888888',
} as const

/** The font files embedded into every document. */
interface FontFiles {
  /** Regular weight. */
  regular: Buffer
  /** Bold weight. */
  bold: Buffer
}

/** Font files, read once on first use. */
let fontFiles: FontFiles | undefined

/**
 * Reads the shipped fonts (Noto Sans, Latin and Cyrillic) once and keeps them.
 *
 * @returns The font files.
 * @throws Error if a font file is missing.
 */
function loadFontFiles(): FontFiles {
  fontFiles ??= {
    regular: readFileSync(join(FONT_DIRECTORY, 'NotoSans-Regular.ttf')),
    bold: readFileSync(join(FONT_DIRECTORY, 'NotoSans-Bold.ttf')),
  }
  return fontFiles
}

/** Horizontal alignment of a text. */
export type TextAlign = 'left' | 'center' | 'right'

/**
 * A column of a table.
 */
export interface TableColumn {
  /** Header text. */
  header: string
  /** Width in points. */
  width: number
  /** Alignment of the cells. */
  align: TextAlign
}

/**
 * Look of a paragraph.
 */
export interface TextStyle {
  /** Whether the bold font is used. */
  bold?: boolean
  /** Font size; the body size by default. */
  size?: number
  /** Alignment; left by default. */
  align?: TextAlign
  /** Whether the text is grey instead of black. */
  muted?: boolean
}

/**
 * Drawing surface of the printed documents (Pure Fabrication): an A4 page flow with embedded
 * fonts, paragraphs, a banner, tables that continue on new pages with their header repeated,
 * signature blocks and a footer with page numbers. It knows how to draw, not what a document
 * contains; that is the job of the builders.
 */
export class PdfCanvas {
  private readonly pdf: PDFKit.PDFDocument
  private columns: TableColumn[] = []
  private footerStart = ''
  private footerEnd = ''

  /**
   * Creates an empty A4 document with the fonts registered.
   */
  constructor() {
    const fonts = loadFontFiles()
    this.pdf = new PDFDocument({ size: 'A4', margin: PAGE_MARGIN, bufferPages: true })
    this.pdf.registerFont(REGULAR_FONT, fonts.regular)
    this.pdf.registerFont(BOLD_FONT, fonts.bold)
    this.applyStyle({})
  }

  /**
   * Width of the area between the left and right margins.
   *
   * @returns The width in points.
   */
  get contentWidth(): number {
    return this.pdf.page.width - 2 * PAGE_MARGIN
  }

  /**
   * Sets the title of the file and the texts of the footer printed on every page.
   *
   * @param title - Title stored in the file properties.
   * @param footerStart - Text at the left of the footer.
   * @param footerEnd - Text at the right of the footer, before the page number.
   */
  describeDocument(title: string, footerStart: string, footerEnd: string): void {
    this.pdf.info.Title = title
    this.footerStart = footerStart
    this.footerEnd = footerEnd
  }

  /**
   * Writes a paragraph across the content width; it wraps when it is too long.
   *
   * @param text - The text.
   * @param style - Look of the paragraph.
   */
  writeText(text: string, style: TextStyle = {}): void {
    this.applyStyle(style)
    this.ensureSpace(this.pdf.heightOfString(text, { width: this.contentWidth }))
    this.pdf.text(text, PAGE_MARGIN, this.pdf.y, {
      width: this.contentWidth,
      align: style.align ?? 'left',
    })
    this.applyStyle({})
  }

  /**
   * Writes a line that starts with a bold label, such as `Supplier: name`.
   *
   * @param label - The label, printed in bold.
   * @param text - The text after the label.
   */
  writeLabeledText(label: string, text: string): void {
    const line = `${label}: ${text}`
    this.applyStyle({})
    this.ensureSpace(this.pdf.heightOfString(line, { width: this.contentWidth }))
    this.pdf
      .font(BOLD_FONT)
      .text(`${label}: `, PAGE_MARGIN, this.pdf.y, { width: this.contentWidth, continued: true })
      .font(REGULAR_FONT)
      .text(text)
  }

  /**
   * Moves the writing position down.
   *
   * @param points - Distance in points.
   */
  addVerticalSpace(points: number): void {
    this.pdf.y += points
  }

  /**
   * Draws a red full-width banner with white bold text.
   *
   * @param text - Text of the banner.
   */
  drawBanner(text: string): void {
    this.applyStyle({ bold: true, size: 11 })
    const textHeight = this.pdf.heightOfString(text, {
      width: this.contentWidth - 2 * CELL_PADDING,
    })
    const height = textHeight + 2 * CELL_PADDING + 2
    this.ensureSpace(height)
    const top = this.pdf.y
    this.pdf.rect(PAGE_MARGIN, top, this.contentWidth, height).fill(COLORS.banner)
    this.pdf
      .fillColor(COLORS.bannerText)
      .text(text, PAGE_MARGIN + CELL_PADDING, top + CELL_PADDING, {
        width: this.contentWidth - 2 * CELL_PADDING,
        align: 'center',
      })
    this.pdf.y = top + height
    this.applyStyle({})
  }

  /**
   * Starts a table: remembers its columns and draws the header row.
   *
   * @param columns - Columns from left to right; their widths should add up to the content width.
   */
  startTable(columns: TableColumn[]): void {
    this.columns = columns
    this.drawHeaderRow()
  }

  /**
   * Draws a row of the current table. A row that does not fit goes to a new page, where the
   * header row is repeated first.
   *
   * @param cells - Texts of the cells, one per column.
   */
  drawTableRow(cells: string[]): void {
    this.applyStyle({})
    const height = this.measureRow(cells)
    if (this.pdf.y + height > this.bottomLimit()) {
      this.pdf.addPage()
      this.drawHeaderRow()
      this.applyStyle({})
    }
    this.drawRow(cells, height)
  }

  /**
   * Draws signature blocks in two columns: a caption, then a line for the signature and one for
   * the full name, each with a small caption below. All blocks stay together on one page.
   *
   * @param captions - Caption of each block, such as `Released by`.
   * @param lineCaptions - Captions under the signature line and under the name line.
   */
  drawSignatureBlocks(captions: string[], lineCaptions: [string, string]): void {
    const rowCount = Math.ceil(captions.length / 2)
    this.ensureSpace(rowCount * SIGNATURE_HEIGHT)
    const top = this.pdf.y
    const columnWidth = (this.contentWidth - SIGNATURE_GAP) / 2
    const signatureWidth = columnWidth * 0.45
    captions.forEach((caption, index) => {
      const left = PAGE_MARGIN + (index % 2) * (columnWidth + SIGNATURE_GAP)
      const blockTop = top + Math.floor(index / 2) * SIGNATURE_HEIGHT
      const lineY = blockTop + 32
      const nameLeft = left + signatureWidth + 12
      this.applyStyle({ bold: true })
      this.pdf.text(caption, left, blockTop, { width: columnWidth })
      this.pdf
        .moveTo(left, lineY)
        .lineTo(left + signatureWidth, lineY)
        .moveTo(nameLeft, lineY)
        .lineTo(left + columnWidth, lineY)
        .lineWidth(0.7)
        .stroke(COLORS.text)
      this.applyStyle({ size: SMALL_SIZE, muted: true })
      this.pdf.text(`(${lineCaptions[0]})`, left, lineY + 3, {
        width: signatureWidth,
        align: 'center',
      })
      this.pdf.text(`(${lineCaptions[1]})`, nameLeft, lineY + 3, {
        width: left + columnWidth - nameLeft,
        align: 'center',
      })
    })
    this.pdf.y = top + rowCount * SIGNATURE_HEIGHT
    this.applyStyle({})
  }

  /**
   * Adds a new page if the next element of the given height does not fit on the current one.
   *
   * @param height - Height of the next element in points.
   */
  ensureSpace(height: number): void {
    if (this.pdf.y + height > this.bottomLimit()) {
      this.pdf.addPage()
    }
  }

  /**
   * Writes the footer on every page and finishes the document.
   *
   * @returns The bytes of the PDF file.
   */
  toBuffer(): Promise<Buffer> {
    this.writeFooters()
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = []
      this.pdf.on('data', (chunk: Buffer) => chunks.push(chunk))
      this.pdf.on('end', () => {
        resolve(Buffer.concat(chunks))
      })
      this.pdf.on('error', reject)
      this.pdf.end()
    })
  }

  /**
   * Writes the footer texts and `Page n of m` at the bottom of every page.
   */
  private writeFooters(): void {
    const { start, count } = this.pdf.bufferedPageRange()
    const halfWidth = this.contentWidth / 2
    const { page: pageCaption, of: ofCaption } = PRINT_CAPTIONS.footer
    for (let pageIndex = start; pageIndex < start + count; pageIndex++) {
      this.pdf.switchToPage(pageIndex)
      const page = this.pdf.page
      const bottomMargin = page.margins.bottom
      // Text below the bottom margin would otherwise start a new page
      page.margins.bottom = 0
      const footerY = page.height - PAGE_MARGIN + 6
      const pageNumber = `${pageCaption} ${(pageIndex + 1).toString()} ${ofCaption} ${count.toString()}`
      this.applyStyle({ size: SMALL_SIZE, muted: true })
      this.pdf.text(this.footerStart, PAGE_MARGIN, footerY, { width: halfWidth, lineBreak: false })
      this.pdf.text(`${this.footerEnd} · ${pageNumber}`, PAGE_MARGIN + halfWidth, footerY, {
        width: halfWidth,
        align: 'right',
        lineBreak: false,
      })
      page.margins.bottom = bottomMargin
    }
  }

  /**
   * Draws the header row of the current table in bold on a grey background.
   */
  private drawHeaderRow(): void {
    const headers = this.columns.map((column) => column.header)
    this.applyStyle({ bold: true })
    const height = this.measureRow(headers)
    this.ensureSpace(height)
    const top = this.pdf.y
    let left = PAGE_MARGIN
    for (const column of this.columns) {
      this.pdf.rect(left, top, column.width, height).fill(COLORS.headerFill)
      left += column.width
    }
    this.drawRow(headers, height)
    this.applyStyle({})
  }

  /**
   * Draws the cells of one row with borders, in the current font, at the writing position.
   *
   * @param cells - Texts of the cells.
   * @param height - Height of the row.
   */
  private drawRow(cells: string[], height: number): void {
    const top = this.pdf.y
    let left = PAGE_MARGIN
    this.columns.forEach((column, index) => {
      this.pdf.rect(left, top, column.width, height).lineWidth(0.5).stroke(COLORS.border)
      this.pdf
        .fillColor(COLORS.text)
        .text(cells[index] ?? '', left + CELL_PADDING, top + CELL_PADDING, {
          width: column.width - 2 * CELL_PADDING,
          align: column.align,
        })
      left += column.width
    })
    this.pdf.y = top + height
  }

  /**
   * Computes the height of a row in the current font: the tallest wrapped cell plus padding.
   *
   * @param cells - Texts of the cells.
   * @returns The height in points.
   */
  private measureRow(cells: string[]): number {
    const textHeights = this.columns.map((column, index) =>
      this.pdf.heightOfString(cells[index] ?? '', { width: column.width - 2 * CELL_PADDING }),
    )
    return Math.max(...textHeights) + 2 * CELL_PADDING
  }

  /**
   * Lowest point the content may reach on a page, above the footer.
   *
   * @returns The y coordinate in points.
   */
  private bottomLimit(): number {
    return this.pdf.page.height - PAGE_MARGIN - FOOTER_SPACE
  }

  /**
   * Sets font, size and colour for the next text.
   *
   * @param style - The look; omitted parts take the body defaults.
   */
  private applyStyle(style: TextStyle): void {
    this.pdf
      .font(style.bold ? BOLD_FONT : REGULAR_FONT)
      .fontSize(style.size ?? BODY_SIZE)
      .fillColor(style.muted ? COLORS.muted : COLORS.text)
  }
}
