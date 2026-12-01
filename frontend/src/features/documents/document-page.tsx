import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toApiError, type ApiError } from '@/api/api-error'
import { DOCUMENT_TYPE_LABELS, QUERY_KEYS } from '@/common/constants'
import { formatTimestamp } from '@/common/format'
import { useLeaveGuard } from '@/common/use-leave-guard'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LeaveConfirmDialog } from '@/components/leave-confirm-dialog'
import { LoadingState } from '@/components/loading-state'
import { PageHeader } from '@/components/page-header'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import { DocumentActions } from '@/features/documents/document-actions'
import { DocumentEditor } from '@/features/documents/document-editor'
import { DocumentStatusTag } from '@/features/documents/document-status-tag'
import { DocumentView } from '@/features/documents/document-view'
import { documentQuery, refreshDocumentEffects } from '@/features/documents/documents.api'
import { DOCUMENT_TYPE_RULES } from '@/features/documents/documents.constants'
import type { StockDocument } from '@/features/documents/documents.types'

/**
 * Describes who changed the state of a document and when.
 *
 * @param stockDocument - The document.
 * @returns One line such as "Posted 30 Nov 2026, 10:15 by Olena Petrenko".
 */
function describeLifecycle(stockDocument: StockDocument): string {
  if (stockDocument.cancelledAt && stockDocument.cancelledBy) {
    return `Cancelled ${formatTimestamp(stockDocument.cancelledAt)} by ${stockDocument.cancelledBy.fullName}`
  }
  if (stockDocument.postedAt && stockDocument.postedBy) {
    return `Posted ${formatTimestamp(stockDocument.postedAt)} by ${stockDocument.postedBy.fullName}`
  }
  return `Created ${formatTimestamp(stockDocument.createdAt)} by ${stockDocument.createdBy.fullName}`
}

/**
 * One document: an editable draft for those who may edit drafts, otherwise a read-only view,
 * with the actions its state and the user's role allow. When someone else has changed the
 * document meanwhile, the page reloads it and says so.
 *
 * @returns The page.
 */
export function DocumentPage() {
  const { documentId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const { allows } = useAuth()
  const documentRecord = useQuery(documentQuery(documentId))
  const [staleNotice, setStaleNotice] = useState<string | null>(null)
  const [isEditorDirty, setEditorDirty] = useState(false)
  const leaveGuard = useLeaveGuard(isEditorDirty)
  const stockDocument = documentRecord.data

  /**
   * Explains that the document was changed elsewhere and loads its current state.
   *
   * @param staleError - The refusal of the server.
   */
  function reloadStale(staleError: ApiError): void {
    setStaleNotice(
      `${staleError.message.replace(/\.$/, '')}. Someone else changed this document meanwhile; the page now shows its current state.`,
    )
    void refreshDocumentEffects(queryClient)
  }

  const staleBanner = staleNotice && (
    <p
      role="alert"
      className="border-caution-line bg-caution-soft text-caution mb-4 rounded-sm border px-3 py-2"
    >
      {staleNotice}
    </p>
  )

  if (!stockDocument) {
    const failureKind = documentRecord.error && toApiError(documentRecord.error).kind
    const isMissing = failureKind === 'not-found' || failureKind === 'validation'
    return (
      <>
        <PageHeader title="Document" />
        {staleBanner}
        {isMissing ? (
          <EmptyState title="Document not found">
            There is no document at this address. A deleted draft cannot be restored.
          </EmptyState>
        ) : documentRecord.error ? (
          <ErrorState error={documentRecord.error} onRetry={() => void documentRecord.refetch()} />
        ) : (
          <LoadingState />
        )}
      </>
    )
  }

  const rules = DOCUMENT_TYPE_RULES[stockDocument.type]
  const isEditable = stockDocument.status === 'DRAFT' && allows('editDrafts')

  return (
    <div className="pb-10">
      <PageHeader
        title={stockDocument.number}
        backLink={{ label: rules.listTitle, to: rules.listPath }}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{DOCUMENT_TYPE_LABELS[stockDocument.type]}</span>
            <DocumentStatusTag status={stockDocument.status} />
            <span>{describeLifecycle(stockDocument)}</span>
          </span>
        }
        actions={
          <DocumentActions
            stockDocument={stockDocument}
            hasUnsavedInput={isEditorDirty}
            onStale={reloadStale}
            onDeleted={() => {
              leaveGuard.allowNextLeave()
              void navigate(rules.listPath)
            }}
          />
        }
      />
      {staleBanner}
      {stockDocument.status === 'CANCELLED' && (
        <p className="border-critical-line bg-critical-soft text-critical mb-4 rounded-sm border px-3 py-2">
          This document was cancelled: reversing movements undid its effect on stock. It is kept for
          the record and prints with a cancellation banner.
        </p>
      )}
      {isEditable ? (
        <DocumentEditor
          key={`${stockDocument.id}:${stockDocument.updatedAt}`}
          documentType={stockDocument.type}
          savedDocument={stockDocument}
          isSaveSecondary={allows('postDocuments')}
          onDirtyChange={setEditorDirty}
          onStale={reloadStale}
          onSaved={(savedDocument) => {
            setStaleNotice(null)
            queryClient.setQueryData(documentQuery(savedDocument.id).queryKey, savedDocument)
            void queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.documents, 'list'] })
            showToast('Draft saved')
          }}
        />
      ) : (
        <DocumentView stockDocument={stockDocument} />
      )}
      <LeaveConfirmDialog blocker={leaveGuard.blocker} />
    </div>
  )
}
