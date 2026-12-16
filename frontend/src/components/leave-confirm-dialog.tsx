import type { Blocker } from 'react-router'
import { Button } from '@/components/button'
import { Dialog } from '@/components/dialog'

/** Props of the leave confirmation. */
interface LeaveConfirmDialogProps {
  /** The navigation held back by `useLeaveGuard`. */
  blocker: Blocker
}

/**
 * Asks whether to leave a page whose input has not been saved. Shown only while a navigation is
 * held back.
 *
 * @param props - The held navigation.
 * @returns The dialog, or nothing.
 */
export function LeaveConfirmDialog({ blocker }: LeaveConfirmDialogProps) {
  if (blocker.state !== 'blocked') {
    return null
  }
  return (
    <Dialog
      title="Leave without saving?"
      onClose={() => {
        blocker.reset()
      }}
    >
      <div className="flex flex-col gap-4">
        <p>The changes on this page have not been saved and will be lost.</p>
        <div className="mt-2 flex justify-end gap-2">
          <Button
            data-autofocus
            onClick={() => {
              blocker.reset()
            }}
          >
            Stay on the page
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              blocker.proceed()
            }}
          >
            Leave and discard
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
