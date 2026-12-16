import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsOptional,
  IsUUID,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { fromDateColumn } from '../../common/calendar-dates'
import { PageQueryDto, SORT_ORDERS, type SortOrder } from '../../common/pagination.dto'
import {
  IsCalendarDate,
  IsMoney,
  IsOptionalText,
  IsQuantity,
  toMoney,
  toQuantity,
} from '../../common/validators'
import { DocumentStatus, DocumentType, WriteOffReason } from '../../generated/prisma/enums'
import { CounterpartySummaryDto } from '../counterparties/counterparties.dto'
import { ProductSummaryDto } from '../products/products.dto'
import { UserSummaryDto } from '../users/users.dto'
import type { DocumentWithLines } from './documents.types'
import { lineAmount, StockDocumentModel } from './state/stock-document.model'

const MAX_COMMENT_LENGTH = 2000
const MAX_LINES = 200
const DOCUMENT_SORT_FIELDS = ['documentDate', 'number', 'createdAt', 'postedAt'] as const

/** Field the document list can be sorted by. */
export type DocumentSortField = (typeof DOCUMENT_SORT_FIELDS)[number]

/**
 * A line of a new or changed document.
 */
export class DocumentLineInputDto {
  /** Product of the line: an existing, active product. */
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId: string

  /** Quantity, greater than zero. */
  @IsQuantity({ positive: true })
  quantity: string

  /**
   * Purchase price per unit (required in a receipt), selling price per unit (optional in a
   * shipment, the product's price by default); not allowed in a write-off.
   */
  @IsMoney({ optional: true })
  unitPrice?: string
}

/**
 * Data of a new draft document. A draft may be incomplete; posting checks the rest.
 */
export class CreateDocumentDto {
  /** Kind of the document; cannot be changed later. */
  @ApiProperty({ enum: DocumentType, enumName: 'DocumentType' })
  @IsEnum(DocumentType)
  type: DocumentType

  /** Informational date of the document, not in the future; today by default. */
  @IsCalendarDate()
  documentDate?: string

  /**
   * Supplier of a receipt or customer of a shipment: an active counterparty of a matching
   * type. A write-off has none.
   */
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  counterpartyId?: string | null

  /** Reason of a write-off; other types have none. */
  @ApiPropertyOptional({ enum: WriteOffReason, enumName: 'WriteOffReason', nullable: true })
  @IsOptional()
  @IsEnum(WriteOffReason)
  writeOffReason?: WriteOffReason | null

  /** Free comment. */
  @IsOptionalText(MAX_COMMENT_LENGTH)
  comment?: string | null

  /** Lines in their order; the same product may appear on several lines. */
  @ApiPropertyOptional({ type: [DocumentLineInputDto], maxItems: MAX_LINES })
  @ValidateIf((_target, fieldValue) => fieldValue !== undefined)
  @IsArray()
  @ArrayMaxSize(MAX_LINES)
  @ValidateNested({ each: true })
  @Type(() => DocumentLineInputDto)
  lines?: DocumentLineInputDto[]
}

/**
 * Values of a draft to change; omitted values stay, `null` clears an optional one. Sent lines
 * replace all lines.
 */
export class UpdateDocumentDto extends PartialType(OmitType(CreateDocumentDto, ['type'] as const), {
  skipNullProperties: false,
}) {}

/**
 * Query parameters of the document list.
 */
export class DocumentQueryDto extends PageQueryDto {
  /** Only documents of this type. */
  @ApiPropertyOptional({ enum: DocumentType, enumName: 'DocumentType' })
  @IsOptional()
  @IsEnum(DocumentType)
  type?: DocumentType

  /** Only documents with this status. */
  @ApiPropertyOptional({ enum: DocumentStatus, enumName: 'DocumentStatus' })
  @IsOptional()
  @IsEnum(DocumentStatus)
  status?: DocumentStatus

  /** Only documents of this counterparty. */
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  counterpartyId?: string

  /** First document date, inclusive. */
  @IsCalendarDate()
  from?: string

  /** Last document date, inclusive. */
  @IsCalendarDate()
  to?: string

  /** Field the list is sorted by. */
  @ApiPropertyOptional({ enum: DOCUMENT_SORT_FIELDS, default: 'documentDate' })
  @IsIn(DOCUMENT_SORT_FIELDS)
  sortBy: DocumentSortField = 'documentDate'

  /** Direction of the sorting; the newest documents come first by default. */
  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsIn(SORT_ORDERS)
  sortOrder: SortOrder = 'desc'
}

/**
 * A line of a document.
 */
export class DocumentLineDto {
  /** Identifier. */
  @ApiProperty({ format: 'uuid' })
  id: string

  /** Position, starting with 1. */
  @ApiProperty({ type: 'integer' })
  lineNo: number

  /** Product. */
  @ApiProperty({ type: ProductSummaryDto })
  product: ProductSummaryDto

  /** Code of the unit of measure. */
  @ApiProperty({ example: 'pcs' })
  unitCode: string

  /** Quantity. */
  @ApiProperty({ example: '3.000' })
  quantity: string

  /** Price per unit. */
  @ApiProperty({ type: String, nullable: true, example: '12.50' })
  unitPrice: string | null

  /** Quantity times price, rounded to cents. */
  @ApiProperty({ type: String, nullable: true, example: '37.50' })
  amount: string | null
}

/**
 * Header fields shared by the document list and the document view.
 */
export class DocumentSummaryDto {
  /** Identifier. */
  @ApiProperty({ format: 'uuid' })
  id: string

  /** Number such as `RCP-2026-000001`, assigned when the draft is created. */
  @ApiProperty({ example: 'RCP-2026-000001' })
  number: string

  /** Kind of the document. */
  @ApiProperty({ enum: DocumentType, enumName: 'DocumentType' })
  type: DocumentType

  /** DRAFT, POSTED or CANCELLED. */
  @ApiProperty({ enum: DocumentStatus, enumName: 'DocumentStatus' })
  status: DocumentStatus

  /** Informational date. */
  @ApiProperty({ format: 'date', example: '2026-11-28' })
  documentDate: string

  /** Supplier or customer. */
  @ApiProperty({ type: CounterpartySummaryDto, nullable: true })
  counterparty: CounterpartySummaryDto | null

  /** Reason of a write-off. */
  @ApiProperty({ enum: WriteOffReason, enumName: 'WriteOffReason', nullable: true })
  writeOffReason: WriteOffReason | null

  /** Number of lines. */
  @ApiProperty({ type: 'integer' })
  lineCount: number

  /** Total of the line amounts. */
  @ApiProperty({ example: '37.50' })
  totalAmount: string

  /** Time of the posting. */
  @ApiProperty({ type: Date, nullable: true })
  postedAt: Date | null

  /** Time of the cancellation. */
  @ApiProperty({ type: Date, nullable: true })
  cancelledAt: Date | null

  /** Creation time. */
  @ApiProperty()
  createdAt: Date

  /**
   * Maps a stored document to its summary.
   *
   * @param document - Stored document with its lines.
   * @returns The summary of that document.
   */
  static fromRecord(document: DocumentWithLines): DocumentSummaryDto {
    return Object.assign(new DocumentSummaryDto(), summaryFields(document))
  }
}

/**
 * A document with its lines and authors.
 */
export class DocumentDto extends DocumentSummaryDto {
  /** Free comment. */
  @ApiProperty({ type: String, nullable: true })
  comment: string | null

  /** Author of the draft. */
  @ApiProperty({ type: UserSummaryDto })
  createdBy: UserSummaryDto

  /** User who posted the document. */
  @ApiProperty({ type: UserSummaryDto, nullable: true })
  postedBy: UserSummaryDto | null

  /** User who cancelled the document. */
  @ApiProperty({ type: UserSummaryDto, nullable: true })
  cancelledBy: UserSummaryDto | null

  /** Lines in their order. */
  @ApiProperty({ type: [DocumentLineDto] })
  lines: DocumentLineDto[]

  /** Time of the last change. */
  @ApiProperty()
  updatedAt: Date

  /**
   * Maps a stored document to its public data.
   *
   * @param document - Stored document with its lines.
   * @returns The public data of that document.
   */
  static override fromRecord(document: DocumentWithLines): DocumentDto {
    const { postedBy, cancelledBy } = document
    return Object.assign(new DocumentDto(), summaryFields(document), {
      comment: document.comment,
      createdBy: UserSummaryDto.fromRecord(document.createdBy),
      postedBy: postedBy ? UserSummaryDto.fromRecord(postedBy) : null,
      cancelledBy: cancelledBy ? UserSummaryDto.fromRecord(cancelledBy) : null,
      lines: document.lines.map((line) => {
        const amount = lineAmount(line.quantity, line.unitPrice)
        return Object.assign(new DocumentLineDto(), {
          id: line.id,
          lineNo: line.lineNo,
          product: ProductSummaryDto.fromRecord(line.product),
          unitCode: line.product.unit.code,
          quantity: toQuantity(line.quantity),
          unitPrice: line.unitPrice ? toMoney(line.unitPrice) : null,
          amount: amount ? toMoney(amount) : null,
        })
      }),
      updatedAt: document.updatedAt,
    })
  }
}

/** The fields of `DocumentSummaryDto` as a plain object. */
type SummaryFields = Pick<DocumentSummaryDto, keyof DocumentSummaryDto>

/**
 * Collects the summary fields of a stored document.
 *
 * @param document - Stored document with its lines.
 * @returns The fields of `DocumentSummaryDto`.
 */
function summaryFields(document: DocumentWithLines): SummaryFields {
  return {
    id: document.id,
    number: document.number,
    type: document.type,
    status: document.status,
    documentDate: fromDateColumn(document.documentDate),
    counterparty: document.counterparty
      ? CounterpartySummaryDto.fromRecord(document.counterparty)
      : null,
    writeOffReason: document.writeOffReason,
    lineCount: document.lines.length,
    totalAmount: toMoney(StockDocumentModel.fromRecord(document).totalAmount()),
    postedAt: document.postedAt,
    cancelledAt: document.cancelledAt,
    createdAt: document.createdAt,
  }
}
