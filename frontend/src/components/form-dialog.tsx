import type { BaseSyntheticEvent } from 'react'
import { joinClassNames } from '@/common/format'
import { Button } from '@/components/button'
import { Dialog, type DialogProps } from '@/components/dialog'
import { FormError } from '@/components/form-error'

/** Props of a dialog that holds a form. */
interface FormDialogProps extends DialogProps {
  /** Submit handler of the form. */
  onSubmit: (event: BaseSyntheticEvent) => void
  /** Caption of the submit button. */
  submitLabel: string
  /** Why the last attempt was rejected. */
  errorMessage?: string | undefined
}

/**
 * A dialog for a short form: error banner, fields, then Cancel and the submit button. Wide
 * dialogs lay the fields out in two columns.
 *
 * @param props - Dialog props, submit handler, captions and the fields.
 * @returns The dialog.
 */
export function FormDialog({
  onSubmit,
  submitLabel,
  errorMessage,
  children,
  ...dialogProps
}: FormDialogProps) {
  const { isBusy = false, isWide, onClose } = dialogProps
  return (
    <Dialog {...dialogProps}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormError message={errorMessage} />
        <div className={joinClassNames('grid gap-4', isWide && 'sm:grid-cols-2')}>{children}</div>
        <div className="mt-2 flex justify-end gap-2">
          <Button disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isBusy={isBusy}>
            {isBusy ? 'Saving…' : submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
