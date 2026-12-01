import { useEffect, useRef } from 'react'
import { useBlocker, type Blocker } from 'react-router'

/** What a page with unsaved input needs to protect it. */
export interface LeaveGuard {
  /** State of the navigation the guard is holding back, if any. */
  blocker: Blocker
  /** Lets the next navigation pass, such as the one after a successful save. */
  allowNextLeave: () => void
}

/**
 * Asks before the user leaves a page with unsaved input: navigations inside the application are
 * held back for a confirmation, closing or reloading the tab gets the browser's own question.
 *
 * @param hasUnsavedInput - Whether the page holds input that has not been saved.
 * @returns The blocker for the confirmation dialog and a way to let a navigation pass.
 */
export function useLeaveGuard(hasUnsavedInput: boolean): LeaveGuard {
  const unsavedRef = useRef(hasUnsavedInput)
  const allowedRef = useRef(false)

  useEffect(() => {
    unsavedRef.current = hasUnsavedInput
    if (!hasUnsavedInput) {
      return
    }
    /**
     * Asks the browser to confirm closing or reloading the tab.
     *
     * @param event - The unload event.
     */
    function warnBeforeUnload(event: BeforeUnloadEvent): void {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', warnBeforeUnload)
    }
  }, [hasUnsavedInput])

  // Refs rather than props: a save navigates before the next render has updated them
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsavedRef.current &&
      !allowedRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  )

  return {
    blocker,
    allowNextLeave: () => {
      allowedRef.current = true
    },
  }
}
