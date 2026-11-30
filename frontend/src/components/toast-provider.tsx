import { useRef, useState, type ReactNode } from 'react'
import { Icon } from '@/components/icon'
import { ToastContext } from '@/components/use-toast'

/** Time a toast stays on screen. */
const TOAST_DURATION_MS = 5000

/** Most toasts on screen; older ones make room for new ones. */
const MAX_TOASTS = 3

/** A confirmation on screen. */
interface Toast {
  /** Number that tells toasts apart. */
  toastId: number
  /** Text of the toast. */
  message: string
}

/** Props of the toast provider. */
interface ToastProviderProps {
  /** The application. */
  children: ReactNode
}

/**
 * Shows confirmations in the lower right corner and announces them to screen readers.
 *
 * @param props - The content that may show toasts.
 * @returns The content with the toast area.
 */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const lastToastId = useRef(0)

  /**
   * Removes a toast.
   *
   * @param toastId - Which toast.
   */
  function dismissToast(toastId: number): void {
    setToasts((shownToasts) => shownToasts.filter((toast) => toast.toastId !== toastId))
  }

  /**
   * Adds a toast and removes it after a while.
   *
   * @param message - Text of the toast.
   */
  function showToast(message: string): void {
    lastToastId.current += 1
    const toastId = lastToastId.current
    setToasts((shownToasts) => [...shownToasts, { toastId, message }].slice(-MAX_TOASTS))
    window.setTimeout(() => {
      dismissToast(toastId)
    }, TOAST_DURATION_MS)
  }

  return (
    <ToastContext value={showToast}>
      {children}
      <div role="status" className="fixed right-4 bottom-4 z-50 flex w-80 flex-col gap-2">
        {toasts.map(({ toastId, message }) => (
          <div
            key={toastId}
            className="bg-surface border-positive-line shadow-overlay border-l-positive flex items-start justify-between gap-3 rounded-md border border-l-4 px-3 py-2"
          >
            <p className="wrap-anywhere">{message}</p>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => {
                dismissToast(toastId)
              }}
              className="text-ink-muted hover:text-ink rounded-sm"
            >
              <Icon name="close" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
