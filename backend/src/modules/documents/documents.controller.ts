import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { ApiPageResponse, type PageDto } from '../../common/pagination.dto'
import type { AuthenticatedUser } from '../../common/types'
import { Role } from '../../generated/prisma/enums'
import {
  CreateDocumentDto,
  DocumentDto,
  DocumentQueryDto,
  DocumentSummaryDto,
  UpdateDocumentDto,
} from './documents.dto'
import { DocumentsService } from './documents.service'

/**
 * REST routes of stock documents. Everyone may read; administrators, managers and storekeepers
 * manage drafts; administrators and managers post and cancel.
 */
@ApiTags('documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  /**
   * Creates the controller.
   *
   * @param documents - Application logic of documents.
   */
  constructor(private readonly documents: DocumentsService) {}

  /**
   * Lists documents page by page.
   *
   * @param documentQuery - Conditions, order and position of the page.
   * @returns The page.
   */
  @Get()
  @ApiPageResponse(DocumentSummaryDto)
  listDocuments(@Query() documentQuery: DocumentQueryDto): Promise<PageDto<DocumentSummaryDto>> {
    return this.documents.listDocuments(documentQuery)
  }

  /**
   * Shows one document with its lines.
   *
   * @param id - Identifier of the document.
   * @returns The document.
   */
  @Get(':id')
  @ApiOkResponse({ type: DocumentDto })
  showDocument(@Param('id', ParseUUIDPipe) id: string): Promise<DocumentDto> {
    return this.documents.findDocument(id)
  }

  /**
   * Prints a posted or cancelled document as a PDF file (invoice, goods receipt note or
   * write-off act), offered as a download named after the document number.
   *
   * @param id - Identifier of the document.
   * @returns The PDF file.
   */
  @Get(':id/pdf')
  @Header('Cache-Control', 'no-store')
  @ApiProduces('application/pdf')
  @ApiOkResponse({ description: 'The PDF file', schema: { type: 'string', format: 'binary' } })
  async downloadPdf(@Param('id', ParseUUIDPipe) id: string): Promise<StreamableFile> {
    const pdf = await this.documents.print(id)
    return new StreamableFile(pdf.content, {
      type: pdf.contentType,
      disposition: `attachment; filename="${pdf.fileName}"`,
      length: pdf.content.length,
    })
  }

  /**
   * Creates a draft.
   *
   * @param newDocument - Data of the draft.
   * @param user - The author.
   * @returns The created draft.
   */
  @Post()
  @Roles(Role.ADMIN, Role.MANAGER, Role.STOREKEEPER)
  @ApiCreatedResponse({ type: DocumentDto })
  createDocument(
    @Body() newDocument: CreateDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentDto> {
    return this.documents.createDocument(newDocument, user.id)
  }

  /**
   * Changes a draft.
   *
   * @param id - Identifier of the document.
   * @param documentChanges - Values to change.
   * @returns The changed draft.
   */
  @Patch(':id')
  @Roles(Role.ADMIN, Role.MANAGER, Role.STOREKEEPER)
  @ApiOkResponse({ type: DocumentDto })
  updateDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() documentChanges: UpdateDocumentDto,
  ): Promise<DocumentDto> {
    return this.documents.updateDocument(id, documentChanges)
  }

  /**
   * Deletes a draft.
   *
   * @param id - Identifier of the document.
   * @returns A promise that resolves once the draft is deleted.
   */
  @Delete(':id')
  @Roles(Role.ADMIN, Role.MANAGER, Role.STOREKEEPER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteDocument(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.documents.deleteDocument(id)
  }

  /**
   * Posts a draft.
   *
   * @param id - Identifier of the document.
   * @param user - The user who posts.
   * @returns The posted document.
   */
  @Post(':id/post')
  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: DocumentDto })
  postDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentDto> {
    return this.documents.post(id, user.id)
  }

  /**
   * Cancels a posted document.
   *
   * @param id - Identifier of the document.
   * @param user - The user who cancels.
   * @returns The cancelled document.
   */
  @Post(':id/cancel')
  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: DocumentDto })
  cancelDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentDto> {
    return this.documents.cancel(id, user.id)
  }
}
