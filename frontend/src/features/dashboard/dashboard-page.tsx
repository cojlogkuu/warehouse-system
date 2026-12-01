import { Link } from 'react-router'
import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { Panel } from '@/components/panel'
import { useAuth } from '@/features/auth/use-auth'
import { DASHBOARD_SECTION_SIZE, MORE_LINK_CLASSES } from '@/features/dashboard/dashboard.constants'
import { DraftsPanel } from '@/features/dashboard/drafts-panel'
import { LowStockPanel } from '@/features/dashboard/low-stock-panel'
import { RecentDocumentsPanel } from '@/features/dashboard/recent-documents-panel'
import { ActiveAlertList } from '@/features/notifications/active-alert-list'

/**
 * The start page: what needs attention now (low stock, drafts) and what happened last (posted
 * documents). Each section appears only for roles that can act on it or see it.
 *
 * @returns The page.
 */
export function DashboardPage() {
  const { profile, allows } = useAuth()
  const canEdit = allows('editDrafts')
  return (
    <div className="pb-10">
      <PageHeader
        title="Dashboard"
        description={
          profile ? `Welcome, ${profile.fullName}. This is what needs attention.` : undefined
        }
        actions={
          canEdit && (
            <>
              <ButtonLink to="/write-offs/new">New write-off</ButtonLink>
              <ButtonLink to="/shipments/new">New shipment</ButtonLink>
              <ButtonLink variant="primary" to="/receipts/new">
                New receipt
              </ButtonLink>
            </>
          )
        }
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {allows('handleNotifications') ? (
          <Panel title="Low-stock alerts">
            <ActiveAlertList limit={DASHBOARD_SECTION_SIZE} />
            <Link to="/notifications" className={`${MORE_LINK_CLASSES} mt-3 inline-block`}>
              All notifications
            </Link>
          </Panel>
        ) : (
          <LowStockPanel />
        )}
        {canEdit ? <DraftsPanel /> : <RecentDocumentsPanel />}
        {canEdit && (
          <div className="xl:col-span-2">
            <RecentDocumentsPanel />
          </div>
        )}
      </div>
    </div>
  )
}
