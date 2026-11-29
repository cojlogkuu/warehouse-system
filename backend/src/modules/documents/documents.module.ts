import { Module } from '@nestjs/common'
import { CounterpartiesModule } from '../counterparties/counterparties.module'
import { StockModule } from '../stock/stock.module'
import { DocumentNumberGenerator } from './document-number-generator'
import { DocumentsController } from './documents.controller'
import { DocumentsRepository } from './documents.repository'
import { DocumentsService } from './documents.service'
import { DocumentHandlerRegistry } from './handlers/document-handler-registry'
import { ReceiptDocumentHandler } from './handlers/receipt-document-handler'
import { ShipmentDocumentHandler } from './handlers/shipment-document-handler'
import { WriteOffDocumentHandler } from './handlers/write-off-document-handler'

/**
 * Receipts, shipments and write-offs: drafts, posting and cancellation.
 */
@Module({
  imports: [StockModule, CounterpartiesModule],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    DocumentsRepository,
    DocumentNumberGenerator,
    DocumentHandlerRegistry,
    ReceiptDocumentHandler,
    ShipmentDocumentHandler,
    WriteOffDocumentHandler,
  ],
})
export class DocumentsModule {}
