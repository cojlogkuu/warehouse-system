import { useQuery } from '@tanstack/react-query'
import { EmptyState } from '@/components/empty-state'
import { Panel } from '@/components/panel'
import { DASHBOARD_SECTION_SIZE } from '@/features/dashboard/dashboard.constants'
import { DocumentSummaryTable } from '@/features/dashboard/document-summary-table'
import { documentListQuery } from '@/features/documents/documents.api'

/**
 * Drafts that have not been posted yet, oldest first.
 *
 * @returns The panel.
 */
export function DraftsPanel() {
  const draftPage = useQuery(
    documentListQuery({
      status: 'DRAFT',
      page: 1,
      pageSize: DASHBOARD_SECTION_SIZE,
      sortBy: 'createdAt',
      sortOrder: 'asc',
    }),
  )
  const total = draftPage.data?.total ?? 0
  return (
    <Panel title="Drafts waiting for posting">
      <DocumentSummaryTable
        label="Drafts waiting for posting"
        summaries={draftPage.data?.items}
        loadError={draftPage.error}
        onRetry={() => void draftPage.refetch()}
        timeColumn="createdAt"
        emptyState={
          <EmptyState title="No drafts">Every document has been posted or deleted.</EmptyState>
        }
      />
      {total > DASHBOARD_SECTION_SIZE && (
        <p className="text-ink-muted mt-3">
          {total - DASHBOARD_SECTION_SIZE} more drafts: see Receipts, Shipments and Write-offs.
        </p>
      )}
    </Panel>
  )
}
