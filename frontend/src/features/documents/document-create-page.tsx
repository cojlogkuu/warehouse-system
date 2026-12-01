import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { QUERY_KEYS } from '@/common/constants'
import { useLeaveGuard } from '@/common/use-leave-guard'
import { LeaveConfirmDialog } from '@/components/leave-confirm-dialog'
import { PageHeader } from '@/components/page-header'
import { useToast } from '@/components/use-toast'
import { DocumentEditor } from '@/features/documents/document-editor'
import { documentQuery } from '@/features/documents/documents.api'
import { DOCUMENT_TYPE_RULES } from '@/features/documents/documents.constants'
import type { DocumentType } from '@/features/documents/documents.types'

/** Props of the page of a new document. */
interface DocumentCreatePageProps {
  /** Type of the new document. */
  documentType: DocumentType
}

/**
 * Starts a new draft. The draft gets its number when it is first saved; the page then moves to
 * the draft's own address.
 *
 * @param props - The document type.
 * @returns The page.
 */
export function DocumentCreatePage({ documentType }: DocumentCreatePageProps) {
  const rules = DOCUMENT_TYPE_RULES[documentType]
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [isEditorDirty, setEditorDirty] = useState(false)
  const leaveGuard = useLeaveGuard(isEditorDirty)

  return (
    <div className="pb-10">
      <PageHeader
        title={`New ${rules.documentName}`}
        description="A draft does not change stock. It gets its number when it is first saved."
        backLink={{ label: rules.listTitle, to: rules.listPath }}
      />
      <DocumentEditor
        documentType={documentType}
        onDirtyChange={setEditorDirty}
        onSaved={(savedDocument) => {
          leaveGuard.allowNextLeave()
          queryClient.setQueryData(documentQuery(savedDocument.id).queryKey, savedDocument)
          void queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.documents, 'list'] })
          showToast(`Draft ${savedDocument.number} created`)
          void navigate(`/documents/${savedDocument.id}`, { replace: true })
        }}
      />
      <LeaveConfirmDialog blocker={leaveGuard.blocker} />
    </div>
  )
}
