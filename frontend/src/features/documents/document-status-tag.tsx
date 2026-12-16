import { DOCUMENT_STATUS_LABELS } from '@/common/constants'
import { Tag } from '@/components/tag'
import type { DocumentStatus } from '@/features/documents/documents.types'

/** Colour of each status: open work, done, undone. */
const STATUS_TONES = {
  DRAFT: 'caution',
  POSTED: 'positive',
  CANCELLED: 'critical',
} as const satisfies Record<DocumentStatus, string>

/** Props of the status tag. */
interface DocumentStatusTagProps {
  /** Status of the document. */
  status: DocumentStatus
}

/**
 * The status of a document as a coloured tag.
 *
 * @param props - The status.
 * @returns The tag.
 */
export function DocumentStatusTag({ status }: DocumentStatusTagProps) {
  return <Tag tone={STATUS_TONES[status]}>{DOCUMENT_STATUS_LABELS[status]}</Tag>
}
