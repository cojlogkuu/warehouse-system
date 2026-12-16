import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { joinClassNames } from '@/common/format'
import { Icon } from '@/components/icon'

/** Props of a dialog. */
export interface DialogProps {
  /** Title of the dialog. */
  title: string
  /** Asks to close the dialog; the parent then stops rendering it. */
  onClose: () => void
  /** Whether an action is running; the dialog cannot be closed meanwhile. */
  isBusy?: boolean
  /** Whether the dialog holds two columns of fields. */
  isWide?: boolean
  /** Content below the title. */
  children: ReactNode
}

/**
 * A modal window on the native `dialog` element, which keeps the focus inside and returns it
 * afterwards. It is open as long as it is rendered. A click outside does not close it, so that
 * typed input is not lost by accident.
 *
 * @param props - Title, close handler and content.
 * @returns The dialog.
 */
export function Dialog({ title, onClose, isBusy, isWide, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    dialog.showModal()
    // The first field, or the button that is safe to press, rather than the close button
    const preferred = dialog.querySelector<HTMLElement>(
      '[data-autofocus], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
    )
    preferred?.focus()
    return () => {
      dialog.close()
    }
  }, [])

  /** Closes the dialog unless an action is running. */
  function requestClose(): void {
    if (!isBusy) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClose={() => {
        // The browser may close it without asking; a reopened dialog is left alone
        if (!dialogRef.current?.open) {
          onClose()
        }
      }}
      className={joinClassNames(
        'bg-surface text-ink border-line-strong shadow-overlay backdrop:bg-ink/45 m-auto max-h-[calc(100vh-3rem)] w-[calc(100vw-3rem)] overflow-auto rounded-lg border p-0',
        isWide ? 'max-w-2xl' : 'max-w-md',
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b px-5 py-3">
        <h2 id={titleId} className="text-section font-serif font-semibold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          disabled={isBusy}
          onClick={requestClose}
          className="text-ink-muted hover:text-ink -mr-1 rounded-sm p-1"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  )
}
