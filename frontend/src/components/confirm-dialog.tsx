import { useMutation } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Button } from '@/components/button'
import { Dialog } from '@/components/dialog'
import { FormError } from '@/components/form-error'

/** Props of a confirmation dialog. */
interface ConfirmDialogProps {
  /** Title of the dialog. */
  title: string
  /** What will happen. */
  children: ReactNode
  /** Caption of the confirming button. */
  confirmLabel: string
  /** Whether the action takes something away. */
  isDestructive?: boolean
  /** Performs the action; a rejection is shown in the dialog. */
  onConfirm: () => Promise<unknown>
  /** Closes the dialog; also called after success. */
  onClose: () => void
}

/**
 * Asks before an action that is not easy to take back, and shows why the server refused it.
 *
 * @param props - Texts, the action and the close handler.
 * @returns The dialog.
 */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  isDestructive,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const confirmation = useMutation({ mutationFn: onConfirm, onSuccess: onClose })
  return (
    <Dialog title={title} onClose={onClose} isBusy={confirmation.isPending}>
      <div className="flex flex-col gap-4">
        <FormError message={confirmation.error?.message} />
        <p className="wrap-anywhere">{children}</p>
        <div className="mt-2 flex justify-end gap-2">
          <Button data-autofocus disabled={confirmation.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={isDestructive ? 'danger' : 'primary'}
            isBusy={confirmation.isPending}
            onClick={() => {
              confirmation.mutate()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
