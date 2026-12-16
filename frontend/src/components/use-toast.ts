import { createContext, use } from 'react'

/** Shows a short confirmation that disappears by itself. */
type ShowToast = (message: string) => void

/** Gives the components below the toast provider the function that shows a toast. */
export const ToastContext = createContext<ShowToast | null>(null)

/**
 * Gives access to the toasts.
 *
 * @returns The function that shows a confirmation.
 * @throws Error outside the toast provider.
 */
export function useToast(): ShowToast {
  const showToast = use(ToastContext)
  if (!showToast) {
    throw new Error('useToast must be used inside ToastProvider')
  }
  return showToast
}
