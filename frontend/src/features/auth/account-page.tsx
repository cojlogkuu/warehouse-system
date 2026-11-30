import { ROLE_LABELS } from '@/common/constants'
import { DetailList } from '@/components/detail-list'
import { PageHeader } from '@/components/page-header'
import { Panel } from '@/components/panel'
import { ChangePasswordForm } from '@/features/auth/change-password-form'
import { useAuth } from '@/features/auth/use-auth'

/**
 * The own account: profile and password.
 *
 * @returns The page.
 */
export function AccountPage() {
  const { profile } = useAuth()
  if (!profile) {
    return null
  }
  return (
    <div className="pb-10">
      <PageHeader title="Account" description="Your profile and password." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Profile">
          <DetailList
            className="grid-cols-1"
            entries={[
              { term: 'Name', detail: profile.fullName },
              { term: 'E-mail', detail: profile.email },
              { term: 'Role', detail: ROLE_LABELS[profile.role] },
            ]}
          />
        </Panel>
        <Panel title="Change password">
          <ChangePasswordForm />
        </Panel>
      </div>
    </div>
  )
}
