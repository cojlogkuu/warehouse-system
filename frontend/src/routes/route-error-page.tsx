import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'

/**
 * Replaces a page that crashed while rendering.
 *
 * @returns The message with a way to reload.
 */
export function RouteErrorPage() {
  return (
    <div role="alert" className="py-10">
      <EmptyState
        title="This page stopped working"
        action={
          <Button
            onClick={() => {
              window.location.assign('/')
            }}
          >
            Reload the application
          </Button>
        }
      >
        Your data is safe. Reload and try again.
      </EmptyState>
    </div>
  )
}
