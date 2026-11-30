import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { LoadingState } from '@/components/loading-state'
import { useAuth } from '@/features/auth/use-auth'

/**
 * Shown while it is unknown whether somebody is logged in, with a retry if the server cannot be
 * asked.
 *
 * @returns The screen.
 */
export function SessionRestoreScreen() {
  const { restoreError, retryRestore } = useAuth()
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="bg-surface w-full max-w-sm rounded-md border">
        {restoreError ? (
          <div role="alert">
            <EmptyState
              title="The session could not be restored"
              action={<Button onClick={retryRestore}>Try again</Button>}
            >
              {restoreError.message}
            </EmptyState>
          </div>
        ) : (
          <LoadingState label="Restoring your session" />
        )}
      </div>
    </main>
  )
}
