import { Injectable } from '@nestjs/common'
import type { SortOrder } from '../../common/pagination.dto'
import type { Prisma } from '../../generated/prisma/client'
import type { DocumentStatus, DocumentType } from '../../generated/prisma/enums'
import { PrismaService } from '../../prisma/prisma.service'
import type { DocumentSortField } from './documents.dto'
import type { DocumentWithLines } from './documents.types'
import type { StockDocumentModel } from './state/stock-document.model'

/** Records loaded together with a document. */
const RELATIONS = {
  counterparty: true,
  createdBy: { select: { id: true, fullName: true } },
  postedBy: { select: { id: true, fullName: true } },
  cancelledBy: { select: { id: true, fullName: true } },
  lines: {
    orderBy: { lineNo: 'asc' },
    include: {
      product: { select: { id: true, sku: true, name: true, unit: { select: { code: true } } } },
    },
  },
} as const satisfies Prisma.StockDocumentInclude

/** Optional conditions of the document list. */
export interface DocumentFilter {
  /** Documents of this type. */
  type?: DocumentType
  /** Documents with this status. */
  status?: DocumentStatus
  /** Documents of this counterparty. */
  counterpartyId?: string
  /** Documents dated on or after this day. */
  dateFrom?: Date
  /** Documents dated on or before this day. */
  dateTo?: Date
}

/** Order and position of a page of documents. */
export interface DocumentPage {
  /** Number of the page, starting with 1. */
  page: number
  /** Number of documents per page. */
  pageSize: number
  /** Field the list is sorted by. */
  sortBy: DocumentSortField
  /** Direction of the sorting. */
  sortOrder: SortOrder
}

/** A product as needed to check a document line. */
export type LineProduct = Prisma.ProductGetPayload<{
  select: { id: true; sku: true; price: true; isActive: true }
}>

/**
 * Data access for the `StockDocument` entity and its lines.
 */
@Injectable()
export class DocumentsRepository {
  /**
   * Creates the repository.
   *
   * @param prisma - Database client.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Reads one page of documents and counts all matching ones, both from one snapshot.
   *
   * @param filter - Conditions the documents must meet.
   * @param page - Order and position of the page.
   * @returns The documents of the page and the total number of matches.
   */
  findPage(
    filter: DocumentFilter,
    { page, pageSize, sortBy, sortOrder }: DocumentPage,
  ): Promise<[DocumentWithLines[], number]> {
    const where: Prisma.StockDocumentWhereInput = {
      type: filter.type,
      status: filter.status,
      counterpartyId: filter.counterpartyId,
      documentDate: { gte: filter.dateFrom, lte: filter.dateTo },
    }
    return this.prisma.$transaction(
      [
        this.prisma.stockDocument.findMany({
          where,
          // Drafts have no posting time; they follow the posted documents in both directions
          orderBy: [
            sortBy === 'postedAt'
              ? { postedAt: { sort: sortOrder, nulls: 'last' } }
              : { [sortBy]: sortOrder },
            { id: sortOrder },
          ],
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: RELATIONS,
        }),
        this.prisma.stockDocument.count({ where }),
      ],
      { isolationLevel: 'RepeatableRead' },
    )
  }

  /**
   * Finds a document by identifier.
   *
   * @param id - Identifier of the document.
   * @returns The document, or `null` if there is none.
   */
  findById(id: string): Promise<DocumentWithLines | null> {
    return this.prisma.stockDocument.findUnique({ where: { id }, include: RELATIONS })
  }

  /**
   * Locks the row of a document until the end of the transaction, then reads it. A second
   * transaction that wants to change the same document waits and then sees its new status.
   *
   * @param id - Identifier of the document.
   * @param transaction - Transaction of the change.
   * @returns The document, or `null` if there is none.
   */
  async findForUpdate(
    id: string,
    transaction: Prisma.TransactionClient,
  ): Promise<DocumentWithLines | null> {
    await transaction.$queryRaw`SELECT id FROM stock_documents WHERE id = ${id}::uuid FOR UPDATE`
    return transaction.stockDocument.findUnique({ where: { id }, include: RELATIONS })
  }

  /**
   * Reads the products named by document lines.
   *
   * @param productIds - Identifiers of the products.
   * @returns The products that exist.
   */
  findProducts(productIds: string[]): Promise<LineProduct[]> {
    return this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, sku: true, price: true, isActive: true },
    })
  }

  /**
   * Inserts a document with its lines.
   *
   * @param data - Values of the new document, lines included.
   * @param transaction - Transaction that also took the document number.
   * @returns The created document.
   */
  create(
    data: Prisma.StockDocumentUncheckedCreateInput,
    transaction: Prisma.TransactionClient,
  ): Promise<DocumentWithLines> {
    return transaction.stockDocument.create({ data, include: RELATIONS })
  }

  /**
   * Changes the header of a document and, if lines are given, replaces all of its lines.
   *
   * @param id - Identifier of the document.
   * @param data - Header values to change.
   * @param lines - New lines, or `undefined` to keep the current ones.
   * @param transaction - Transaction that holds the lock of the document row.
   * @returns The changed document.
   */
  update(
    id: string,
    data: Prisma.StockDocumentUncheckedUpdateInput,
    lines: Prisma.DocumentLineCreateManyDocumentInput[] | undefined,
    transaction: Prisma.TransactionClient,
  ): Promise<DocumentWithLines> {
    return transaction.stockDocument.update({
      where: { id },
      data: {
        ...data,
        ...(lines && { lines: { deleteMany: {}, createMany: { data: lines } } }),
      },
      include: RELATIONS,
    })
  }

  /**
   * Deletes a document; its lines go with it.
   *
   * @param id - Identifier of the document.
   * @param transaction - Transaction that holds the lock of the document row.
   * @returns A promise that resolves once the document is deleted.
   */
  async delete(id: string, transaction: Prisma.TransactionClient): Promise<void> {
    await transaction.stockDocument.delete({ where: { id }, select: { id: true } })
  }

  /**
   * Stores the status of a document and who changed it when.
   *
   * @param document - The document after its transition.
   * @param transaction - Transaction that holds the lock of the document row.
   * @returns The stored document.
   */
  saveLifecycle(
    document: StockDocumentModel,
    transaction: Prisma.TransactionClient,
  ): Promise<DocumentWithLines> {
    return transaction.stockDocument.update({
      where: { id: document.id },
      data: {
        status: document.status,
        postedById: document.postedById,
        postedAt: document.postedAt,
        cancelledById: document.cancelledById,
        cancelledAt: document.cancelledAt,
      },
      include: RELATIONS,
    })
  }
}
