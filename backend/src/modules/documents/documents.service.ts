import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { assertDateRange, currentCalendarDate, toDateColumn } from '../../common/calendar-dates'
import { PageDto } from '../../common/pagination.dto'
import type { Prisma } from '../../generated/prisma/client'
import { DocumentType } from '../../generated/prisma/enums'
import { PrismaService } from '../../prisma/prisma.service'
import { CounterpartiesService } from '../counterparties/counterparties.service'
import { SettingsService } from '../settings/settings.service'
import { StockEventPublisher } from '../stock/events/stock-event-publisher'
import type { StockChangedEvent } from '../stock/events/stock-observer'
import { LOCKING_TRANSACTION_OPTIONS } from './documents.constants'
import {
  type CreateDocumentDto,
  DocumentDto,
  type DocumentLineInputDto,
  type DocumentQueryDto,
  DocumentSummaryDto,
  type UpdateDocumentDto,
} from './documents.dto'
import { DocumentsRepository } from './documents.repository'
import type { DocumentWithLines } from './documents.types'
import { DocumentNumberGenerator } from './document-number-generator'
import type { DocumentHandler } from './handlers/document-handler'
import { DocumentHandlerRegistry } from './handlers/document-handler-registry'
import type { PdfFile } from './printing/pdf-file'
import type { DocumentActionContext } from './state/document-state'
import { StockDocumentModel } from './state/stock-document.model'

/** A lifecycle action of a document: posting or cancelling. */
type LifecycleAction = (
  document: StockDocumentModel,
  context: DocumentActionContext,
) => Promise<StockChangedEvent[]>

/** Header values of a draft that depend on the document type. */
interface TypedHeader {
  /** Counterparty, `null` to clear it, `undefined` to keep it. */
  counterpartyId?: string | null
  /** Write-off reason, `null` to clear it, `undefined` to keep it. */
  writeOffReason?: string | null
  /** Informational date, `undefined` to keep it. */
  documentDate?: string
}

/**
 * Application logic of stock documents: drafts, posting and cancellation. Lifecycle rules live
 * in the states, stock changes in the posters; this service opens the transactions, takes the
 * locks, and publishes the stock changes after the commit.
 */
@Injectable()
export class DocumentsService {
  /**
   * Creates the service.
   *
   * @param prisma - Database client, used to open transactions.
   * @param documents - Data access for documents.
   * @param numbers - Hands out document numbers.
   * @param handlers - Finds the handler of a document type.
   * @param counterparties - Checks the counterparty of a draft.
   * @param stockEvents - Tells the observers about committed stock changes.
   * @param settings - Provides the company details printed on documents.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: DocumentsRepository,
    private readonly numbers: DocumentNumberGenerator,
    private readonly handlers: DocumentHandlerRegistry,
    private readonly counterparties: CounterpartiesService,
    private readonly stockEvents: StockEventPublisher,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Lists one page of documents.
   *
   * @param documentQuery - Conditions, order and position of the page.
   * @returns The page.
   * @throws BadRequestException if the period ends before it starts.
   */
  async listDocuments(documentQuery: DocumentQueryDto): Promise<PageDto<DocumentSummaryDto>> {
    const { from: fromDate, to: toDate } = documentQuery
    assertDateRange(fromDate, toDate)
    const [documents, totalCount] = await this.documents.findPage(
      {
        type: documentQuery.type,
        status: documentQuery.status,
        counterpartyId: documentQuery.counterpartyId,
        dateFrom: fromDate ? toDateColumn(fromDate) : undefined,
        dateTo: toDate ? toDateColumn(toDate) : undefined,
      },
      documentQuery,
    )
    return PageDto.fromRecords(
      documents.map((document) => DocumentSummaryDto.fromRecord(document)),
      totalCount,
      documentQuery,
    )
  }

  /**
   * Returns one document with its lines.
   *
   * @param id - Identifier of the document.
   * @returns The document.
   * @throws NotFoundException if there is no such document.
   */
  async findDocument(id: string): Promise<DocumentDto> {
    return DocumentDto.fromRecord(await this.getExistingDocument(id))
  }

  /**
   * Creates a draft and gives it the next number of its type and year.
   *
   * @param newDocument - Data of the draft.
   * @param userId - Author of the draft.
   * @returns The created draft.
   * @throws BadRequestException if a value does not fit the document type.
   * @throws UnprocessableEntityException if the counterparty or a product cannot be used.
   */
  async createDocument(newDocument: CreateDocumentDto, userId: string): Promise<DocumentDto> {
    const handler = this.handlers.getHandler(newDocument.type)
    const documentDate = newDocument.documentDate ?? currentCalendarDate()
    await this.assertHeaderAllowed(handler, {
      counterpartyId: newDocument.counterpartyId,
      writeOffReason: newDocument.writeOffReason,
      documentDate,
    })
    const lines = await this.prepareLines(handler.type, newDocument.lines ?? [])
    const document = await this.prisma.$transaction(async (transaction) => {
      const number = await this.numbers.nextNumber(
        handler.type,
        handler.numberPrefix,
        new Date().getFullYear(),
        transaction,
      )
      return this.documents.create(
        {
          number,
          type: handler.type,
          documentDate: toDateColumn(documentDate),
          counterpartyId: newDocument.counterpartyId,
          writeOffReason: newDocument.writeOffReason,
          comment: newDocument.comment,
          createdById: userId,
          lines: { createMany: { data: lines } },
        },
        transaction,
      )
    }, LOCKING_TRANSACTION_OPTIONS)
    return DocumentDto.fromRecord(document)
  }

  /**
   * Changes a draft. Sent lines replace all lines; the type cannot change.
   *
   * @param id - Identifier of the document.
   * @param documentChanges - Values to change.
   * @returns The changed draft.
   * @throws NotFoundException if there is no such document.
   * @throws InvalidDocumentTransitionException if the document is not a draft.
   * @throws BadRequestException if a value does not fit the document type.
   * @throws UnprocessableEntityException if the counterparty or a product cannot be used.
   */
  async updateDocument(id: string, documentChanges: UpdateDocumentDto): Promise<DocumentDto> {
    // An unknown or no longer editable document is reported before wrong values
    const current = StockDocumentModel.fromRecord(await this.getExistingDocument(id))
    current.assertEditable()
    const handler = this.handlers.getHandler(current.type)
    await this.assertHeaderAllowed(handler, documentChanges)
    const lines = documentChanges.lines
      ? await this.prepareLines(handler.type, documentChanges.lines)
      : undefined
    const document = await this.prisma.$transaction(async (transaction) => {
      StockDocumentModel.fromRecord(await this.lockDocument(id, transaction)).assertEditable()
      return this.documents.update(
        id,
        {
          documentDate: documentChanges.documentDate
            ? toDateColumn(documentChanges.documentDate)
            : undefined,
          counterpartyId: documentChanges.counterpartyId,
          writeOffReason: documentChanges.writeOffReason,
          comment: documentChanges.comment,
        },
        lines,
        transaction,
      )
    }, LOCKING_TRANSACTION_OPTIONS)
    return DocumentDto.fromRecord(document)
  }

  /**
   * Deletes a draft with its lines.
   *
   * @param id - Identifier of the document.
   * @returns A promise that resolves once the draft is deleted.
   * @throws NotFoundException if there is no such document.
   * @throws InvalidDocumentTransitionException if the document is not a draft.
   */
  async deleteDocument(id: string): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      StockDocumentModel.fromRecord(await this.lockDocument(id, transaction)).assertDeletable()
      await this.documents.delete(id, transaction)
    }, LOCKING_TRANSACTION_OPTIONS)
  }

  /**
   * Posts a draft: writes its movements to the ledger and changes the stock, all in one
   * transaction under the locks of the document and its products; then tells the observers.
   *
   * @param id - Identifier of the document.
   * @param userId - User who posts.
   * @returns The posted document.
   * @throws NotFoundException if there is no such document.
   * @throws InvalidDocumentTransitionException if the document is not a draft.
   * @throws DocumentValidationException if the document is incomplete.
   * @throws InsufficientStockException if a product does not have enough stock.
   */
  post(id: string, userId: string): Promise<DocumentDto> {
    return this.runLifecycleAction(id, userId, (document, context) => document.post(context))
  }

  /**
   * Cancels a posted document: writes reversing movements and changes the stock back, all in
   * one transaction under the same locks; then tells the observers.
   *
   * @param id - Identifier of the document.
   * @param userId - User who cancels.
   * @returns The cancelled document.
   * @throws NotFoundException if there is no such document.
   * @throws InvalidDocumentTransitionException if the document is not posted.
   * @throws InsufficientStockException if a product would get a negative stock.
   */
  cancel(id: string, userId: string): Promise<DocumentDto> {
    return this.runLifecycleAction(id, userId, (document, context) => document.cancel(context))
  }

  /**
   * Prints a posted or cancelled document with the print builder of its type.
   *
   * @param id - Identifier of the document.
   * @returns The PDF file.
   * @throws NotFoundException if there is no such document.
   * @throws InvalidDocumentTransitionException if the document is a draft.
   */
  async print(id: string): Promise<PdfFile> {
    const document = StockDocumentModel.fromRecord(await this.getExistingDocument(id))
    document.assertPrintable()
    const company = await this.settings.getCompanyDetails()
    return this.handlers.getHandler(document.type).print(document, company)
  }

  /**
   * Runs a lifecycle action in the order of the sequence diagram: begin the transaction, load
   * and lock the document, get its handler, let the state act, save the status, commit, and
   * only then publish the stock changes.
   *
   * @param id - Identifier of the document.
   * @param userId - Acting user.
   * @param lifecycleAction - Posting or cancelling.
   * @returns The changed document.
   * @throws NotFoundException if there is no such document.
   */
  private async runLifecycleAction(
    id: string,
    userId: string,
    lifecycleAction: LifecycleAction,
  ): Promise<DocumentDto> {
    const { document, events } = await this.prisma.$transaction(async (transaction) => {
      const model = StockDocumentModel.fromRecord(await this.lockDocument(id, transaction))
      const handler = this.handlers.getHandler(model.type)
      const stockChanges = await lifecycleAction(model, {
        handler,
        transaction,
        userId,
        occurredAt: new Date(),
      })
      return {
        document: await this.documents.saveLifecycle(model, transaction),
        events: stockChanges,
      }
    }, LOCKING_TRANSACTION_OPTIONS)
    await this.stockEvents.publish(events)
    return DocumentDto.fromRecord(document)
  }

  /**
   * Checks the header values that depend on the document type and the counterparty.
   *
   * @param handler - Handler of the document type.
   * @param header - Values sent; omitted ones are not checked.
   * @returns A promise that resolves if the values can be used.
   * @throws BadRequestException if a value does not fit the document type.
   * @throws UnprocessableEntityException if the counterparty cannot be used.
   */
  private async assertHeaderAllowed(handler: DocumentHandler, header: TypedHeader): Promise<void> {
    const takesCounterparty = handler.allowedCounterpartyTypes.length > 0
    if (!takesCounterparty && header.counterpartyId) {
      throw new BadRequestException('A write-off has no counterparty')
    }
    if (handler.type !== DocumentType.WRITE_OFF && header.writeOffReason) {
      throw new BadRequestException('Only a write-off has a reason')
    }
    if (header.documentDate && header.documentDate > currentCalendarDate()) {
      throw new BadRequestException('documentDate must not be in the future')
    }
    if (header.counterpartyId) {
      await this.counterparties.assertCounterpartyType(
        header.counterpartyId,
        handler.allowedCounterpartyTypes,
      )
    }
  }

  /**
   * Checks the lines of a draft and turns them into rows.
   *
   * @param type - Type of the document.
   * @param lineInputs - Lines as sent.
   * @returns The rows to insert, numbered from 1.
   * @throws BadRequestException if a price does not fit the document type.
   * @throws UnprocessableEntityException if a product does not exist or is inactive.
   */
  private async prepareLines(
    type: DocumentType,
    lineInputs: DocumentLineInputDto[],
  ): Promise<Prisma.DocumentLineCreateManyDocumentInput[]> {
    lineInputs.forEach((lineInput, index) => {
      const lineNo = (index + 1).toString()
      if (type === DocumentType.RECEIPT && lineInput.unitPrice === undefined) {
        throw new BadRequestException(`Line ${lineNo} of a receipt needs a unit price`)
      }
      if (type === DocumentType.WRITE_OFF && lineInput.unitPrice !== undefined) {
        throw new BadRequestException(`Line ${lineNo}: a write-off line has no unit price`)
      }
    })
    const products = new Map(
      (await this.documents.findProducts(lineInputs.map((line) => line.productId))).map(
        (product) => [product.id, product],
      ),
    )
    return lineInputs.map((lineInput, index) => {
      const product = products.get(lineInput.productId)
      if (!product) {
        throw new UnprocessableEntityException(`Product ${lineInput.productId} not found`)
      }
      if (!product.isActive) {
        throw new UnprocessableEntityException(`Product ${product.sku} is inactive`)
      }
      // A shipment line without a price is sold at the current selling price
      const shipmentPrice = type === DocumentType.SHIPMENT ? product.price : undefined
      return {
        lineNo: index + 1,
        productId: product.id,
        quantity: lineInput.quantity,
        unitPrice: lineInput.unitPrice ?? shipmentPrice,
      }
    })
  }

  /**
   * Reads a document that must exist.
   *
   * @param id - Identifier of the document.
   * @returns The document.
   * @throws NotFoundException if there is no such document.
   */
  private async getExistingDocument(id: string): Promise<DocumentWithLines> {
    const document = await this.documents.findById(id)
    if (!document) {
      throw this.documentNotFound()
    }
    return document
  }

  /**
   * Locks the row of a document that must exist and reads it.
   *
   * @param id - Identifier of the document.
   * @param transaction - Transaction of the change.
   * @returns The document.
   * @throws NotFoundException if there is no such document.
   */
  private async lockDocument(
    id: string,
    transaction: Prisma.TransactionClient,
  ): Promise<DocumentWithLines> {
    const document = await this.documents.findForUpdate(id, transaction)
    if (!document) {
      throw this.documentNotFound()
    }
    return document
  }

  /**
   * Builds the error for an unknown identifier.
   *
   * @returns The error.
   */
  private documentNotFound(): NotFoundException {
    return new NotFoundException('Document not found')
  }
}
