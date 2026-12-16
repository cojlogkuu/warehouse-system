import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'

/** Props of an error state. */
interface ErrorStateProps {
  /** The failure; its message is shown. */
  error: Error
  /** Loads the content again. */
  onRetry: () => void
}

/**
 * Shown where content would be when it could not be loaded.
 *
 * @param props - The failure and a way to try again.
 * @returns The message with a retry button.
 */
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <div role="alert">
      <EmptyState
        title="This could not be loaded"
        action={<Button onClick={onRetry}>Try again</Button>}
      >
        {error.message}
      </EmptyState>
    </div>
  )
}
