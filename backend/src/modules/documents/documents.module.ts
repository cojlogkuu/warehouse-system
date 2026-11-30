import { Module } from '@nestjs/common'
import { CounterpartiesModule } from '../counterparties/counterparties.module'
import { SettingsModule } from '../settings/settings.module'
import { StockModule } from '../stock/stock.module'
import { DocumentNumberGenerator } from './document-number-generator'
import { DocumentsController } from './documents.controller'
import { DocumentsRepository } from './documents.repository'
import { DocumentsService } from './documents.service'
import { DocumentHandlerRegistry } from './handlers/document-handler-registry'
import { ReceiptDocumentHandler } from './handlers/receipt-document-handler'
import { ShipmentDocumentHandler } from './handlers/shipment-document-handler'
import { WriteOffDocumentHandler } from './handlers/write-off-document-handler'
import { PrintableDocumentDirector } from './printing/printable-document-director'

/**
 * Receipts, shipments and write-offs: drafts, posting, cancellation and printing.
 */
@Module({
  imports: [StockModule, CounterpartiesModule, SettingsModule],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    DocumentsRepository,
    DocumentNumberGenerator,
    DocumentHandlerRegistry,
    ReceiptDocumentHandler,
    ShipmentDocumentHandler,
    WriteOffDocumentHandler,
    PrintableDocumentDirector,
  ],
})
export class DocumentsModule {}
