import { useQuery } from '@tanstack/react-query'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { PageHeader } from '@/components/page-header'
import { settingsQuery } from '@/features/settings/settings.api'
import { SettingsForm } from '@/features/settings/settings-form'

/**
 * The settings of the system, for administrators.
 *
 * @returns The page.
 */
export function SettingsPage() {
  const settings = useQuery(settingsQuery())
  return (
    <div className="pb-10">
      <PageHeader title="Settings" description="Company details and rules of the stock." />
      {settings.data ? (
        <SettingsForm settings={settings.data} />
      ) : settings.error ? (
        <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : (
        <LoadingState />
      )}
    </div>
  )
}
