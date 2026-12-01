import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { EmptyState } from '@/components/empty-state'
import { Panel } from '@/components/panel'
import { DASHBOARD_SECTION_SIZE, MORE_LINK_CLASSES } from '@/features/dashboard/dashboard.constants'
import { DocumentSummaryTable } from '@/features/dashboard/document-summary-table'
import { documentListQuery } from '@/features/documents/documents.api'

/**
 * The documents posted most recently.
 *
 * @returns The panel.
 */
export function RecentDocumentsPanel() {
  const postedPage = useQuery(
    documentListQuery({
      status: 'POSTED',
      page: 1,
      pageSize: DASHBOARD_SECTION_SIZE,
      sortBy: 'postedAt',
      sortOrder: 'desc',
    }),
  )
  return (
    <Panel title="Recently posted">
      <DocumentSummaryTable
        label="Recently posted"
        summaries={postedPage.data?.items}
        loadError={postedPage.error}
        onRetry={() => void postedPage.refetch()}
        timeColumn="postedAt"
        emptyState={
          <EmptyState title="Nothing posted yet">Posted documents appear here.</EmptyState>
        }
      />
      <Link to="/movements" className={`${MORE_LINK_CLASSES} mt-3 inline-block`}>
        Open the movements
      </Link>
    </Panel>
  )
}
