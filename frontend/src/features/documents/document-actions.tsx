import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toApiError, type ApiError } from '@/api/api-error'
import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Icon } from '@/components/icon'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import {
  cancelDocument,
  deleteDocument,
  downloadDocumentPdf,
  postDocument,
  refreshDocumentEffects,
} from '@/features/documents/documents.api'
import { DOCUMENT_TYPE_RULES } from '@/features/documents/documents.constants'
import type { StockDocument } from '@/features/documents/documents.types'

/** An action that asks for confirmation first. */
type ConfirmedAction = 'post' | 'cancel' | 'delete'

/** Props of the document actions. */
interface DocumentActionsProps {
  /** The shown document. */
  stockDocument: StockDocument
  /** Whether the editor holds unsaved input; posting waits for a save. */
  hasUnsavedInput: boolean
  /** Runs when the document was changed or removed by someone else meanwhile. */
  onStale: (staleError: ApiError) => void
  /** Runs after the draft has been deleted. */
  onDeleted: () => void
}

/**
 * The lifecycle actions a user may take on a document in its current state: delete or post a
 * draft, cancel a posted document, download the printable form of a posted or cancelled one.
 * Each irreversible action says first what will happen to stock.
 *
 * @param props - The document, its editor state and the handlers.
 * @returns The buttons and their dialogs.
 */
export function DocumentActions({
  stockDocument,
  hasUnsavedInput,
  onStale,
  onDeleted,
}: DocumentActionsProps) {
  const { allows } = useAuth()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [confirmedAction, setConfirmedAction] = useState<ConfirmedAction | null>(null)
  const download = useMutation({
    mutationFn: () => downloadDocumentPdf(stockDocument.id, stockDocument.number),
  })
  const rules = DOCUMENT_TYPE_RULES[stockDocument.type]
  const isDraft = stockDocument.status === 'DRAFT'
  const canPost = isDraft && allows('postDocuments')
  const canDelete = isDraft && allows('editDrafts')
  const canCancel = stockDocument.status === 'POSTED' && allows('postDocuments')
  const lineCount = stockDocument.lines.length

  /**
   * Runs an action of the lifecycle. A document that someone else has changed meanwhile is
   * reloaded instead of reporting a failure in the dialog.
   *
   * @param runAction - Sends the request.
   * @param successText - Message of the toast.
   * @param afterSuccess - Runs after success, before the data is reloaded.
   * @returns A promise that rejects with the server's refusal.
   */
  async function runLifecycleAction(
    runAction: () => Promise<unknown>,
    successText: string,
    afterSuccess?: () => void,
  ): Promise<void> {
    try {
      await runAction()
      showToast(successText)
      afterSuccess?.()
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.kind === 'conflict' || apiError.kind === 'not-found') {
        onStale(apiError)
        return
      }
      throw error
    } finally {
      await refreshDocumentEffects(queryClient)
    }
  }

  /** Closes the open dialog. */
  function closeDialog(): void {
    setConfirmedAction(null)
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {!isDraft && (
          <ButtonLink to={`/movements?documentId=${stockDocument.id}`}>Movements</ButtonLink>
        )}
        {canDelete && (
          <Button
            onClick={() => {
              setConfirmedAction('delete')
            }}
          >
            Delete draft
          </Button>
        )}
        {canCancel && (
          <Button
            onClick={() => {
              setConfirmedAction('cancel')
            }}
          >
            Cancel document
          </Button>
        )}
        {!isDraft && (
          <Button
            variant="primary"
            isBusy={download.isPending}
            onClick={() => {
              download.mutate()
            }}
          >
            <Icon name="download" />
            Download PDF
          </Button>
        )}
        {canPost && (
          <Button
            variant="primary"
            disabled={hasUnsavedInput}
            aria-describedby={hasUnsavedInput ? 'post-hint' : undefined}
            onClick={() => {
              setConfirmedAction('post')
            }}
          >
            Post
          </Button>
        )}
      </div>
      {canPost && hasUnsavedInput && (
        <p id="post-hint" className="text-ink-muted text-xs">
          Save the draft before posting it.
        </p>
      )}
      {download.error && (
        <p role="alert" className="text-critical max-w-sm text-right text-xs">
          {download.error.message}
        </p>
      )}

      {confirmedAction === 'post' && (
        <ConfirmDialog
          title={`Post ${stockDocument.number}`}
          confirmLabel="Post"
          onConfirm={() =>
            runLifecycleAction(
              () => postDocument(stockDocument.id),
              `${stockDocument.number} posted`,
            )
          }
          onClose={closeDialog}
        >
          {rules.postEffect} After posting, the {rules.documentName} can no longer be edited, only
          cancelled.
        </ConfirmDialog>
      )}
      {confirmedAction === 'cancel' && (
        <ConfirmDialog
          title={`Cancel ${stockDocument.number}`}
          confirmLabel="Cancel document"
          isDestructive
          onConfirm={() =>
            runLifecycleAction(
              () => cancelDocument(stockDocument.id),
              `${stockDocument.number} cancelled`,
            )
          }
          onClose={closeDialog}
        >
          {rules.cancelEffect} The document stays in the history as cancelled and cannot be posted
          again.
        </ConfirmDialog>
      )}
      {confirmedAction === 'delete' && (
        <ConfirmDialog
          title={`Delete ${stockDocument.number}`}
          confirmLabel="Delete draft"
          isDestructive
          onConfirm={() =>
            runLifecycleAction(
              () => deleteDocument(stockDocument.id),
              `${stockDocument.number} deleted`,
              onDeleted,
            )
          }
          onClose={closeDialog}
        >
          The draft and its {lineCount} {lineCount === 1 ? 'line are' : 'lines are'} deleted. Stock
          does not change, because a draft has never affected it. The number {stockDocument.number}{' '}
          is not used again.
        </ConfirmDialog>
      )}
    </div>
  )
}
