import { keepPreviousData, queryOptions, type QueryClient } from '@tanstack/react-query'
import { readAttachmentName, saveBlobAsFile } from '@/api/file-download'
import { httpClient } from '@/api/http-client'
import { QUERY_KEYS } from '@/common/constants'
import type { Page } from '@/common/types'
import type {
  DocumentChanges,
  DocumentFilter,
  DocumentSummary,
  NewDocument,
  StockDocument,
} from '@/features/documents/documents.types'

/**
 * Describes the query of one page of documents. The previous page stays on screen while the
 * next one loads.
 *
 * @param filter - Conditions, order and position of the page.
 * @returns The query options.
 */
export function documentListQuery(filter: DocumentFilter) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.documents, 'list', filter],
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<Page<DocumentSummary>>('/documents', {
        params: filter,
        signal,
      })
      return response.data
    },
    placeholderData: keepPreviousData,
  })
}

/**
 * Describes the query of one document with its lines.
 *
 * @param documentId - Identifier of the document.
 * @returns The query options.
 */
export function documentQuery(documentId: string) {
  return queryOptions({
    queryKey: [...QUERY_KEYS.documents, 'detail', documentId],
    queryFn: async ({ signal }) => {
      // The identifier comes from the address bar, so it must not change the path
      const response = await httpClient.get<StockDocument>(
        `/documents/${encodeURIComponent(documentId)}`,
        { signal },
      )
      return response.data
    },
  })
}

/**
 * Creates a draft. Its number is assigned at once.
 *
 * @param newDocument - Type, header and lines.
 * @returns The created draft.
 * @throws ApiError if a value or reference is rejected.
 */
export async function createDocument(newDocument: NewDocument): Promise<StockDocument> {
  const response = await httpClient.post<StockDocument>('/documents', newDocument)
  return response.data
}

/**
 * Changes a draft. Sent lines replace all lines.
 *
 * @param documentId - Identifier of the draft.
 * @param documentChanges - Values to change.
 * @returns The changed draft.
 * @throws ApiError if a value is rejected or the document is no longer a draft (409).
 */
export async function updateDocument(
  documentId: string,
  documentChanges: DocumentChanges,
): Promise<StockDocument> {
  const response = await httpClient.patch<StockDocument>(
    `/documents/${documentId}`,
    documentChanges,
  )
  return response.data
}

/**
 * Deletes a draft with its lines. Stock is not affected.
 *
 * @param documentId - Identifier of the draft.
 * @returns A promise that resolves once the draft is gone.
 * @throws ApiError if the document is no longer a draft (409).
 */
export async function deleteDocument(documentId: string): Promise<void> {
  await httpClient.delete(`/documents/${documentId}`)
}

/**
 * Posts a draft: its movements are written to the ledger and the stock changes.
 *
 * @param documentId - Identifier of the draft.
 * @returns The posted document.
 * @throws ApiError if it is incomplete (400), not a draft (409) or stock is short (422).
 */
export async function postDocument(documentId: string): Promise<StockDocument> {
  const response = await httpClient.post<StockDocument>(`/documents/${documentId}/post`)
  return response.data
}

/**
 * Cancels a posted document: reversing movements undo its effect on stock.
 *
 * @param documentId - Identifier of the document.
 * @returns The cancelled document.
 * @throws ApiError if it is not posted (409) or a stock would become negative (422).
 */
export async function cancelDocument(documentId: string): Promise<StockDocument> {
  const response = await httpClient.post<StockDocument>(`/documents/${documentId}/cancel`)
  return response.data
}

/**
 * Downloads the printable form of a posted or cancelled document and hands it to the browser.
 *
 * @param documentId - Identifier of the document.
 * @param documentNumber - Used as the file name if the server names none.
 * @returns A promise that resolves once the file is handed over.
 * @throws ApiError if the document cannot be printed.
 */
export async function downloadDocumentPdf(
  documentId: string,
  documentNumber: string,
): Promise<void> {
  const response = await httpClient.get<Blob>(`/documents/${documentId}/pdf`, {
    responseType: 'blob',
  })
  const contentDisposition: unknown = response.headers['content-disposition']
  const fileName = readAttachmentName(
    typeof contentDisposition === 'string' ? contentDisposition : undefined,
    `${documentNumber}.pdf`,
  )
  saveBlobAsFile(response.data, fileName)
}

/**
 * Reloads everything a change of a document can affect: documents, stock, movements, products,
 * alerts and reports.
 *
 * @param queryClient - Cache of server data.
 * @returns A promise that resolves once the shown data is fresh.
 */
export async function refreshDocumentEffects(queryClient: QueryClient): Promise<void> {
  await Promise.all(
    [
      QUERY_KEYS.documents,
      QUERY_KEYS.stock,
      QUERY_KEYS.movements,
      QUERY_KEYS.products,
      QUERY_KEYS.notifications,
      QUERY_KEYS.reports,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  )
}
