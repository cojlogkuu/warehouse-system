import { useQuery } from '@tanstack/react-query'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/icon'
import { ActiveAlertList } from '@/features/notifications/active-alert-list'
import { activeCountQuery } from '@/features/notifications/notifications.api'

/** Width of the alert panel in pixels. */
const PANEL_WIDTH = 384

/** Distance of the panel from the edges of the window. */
const EDGE_GAP = 8

/** Most alerts shown in the panel. */
const PANEL_ALERT_COUNT = 8

/**
 * Formats the number on the badge.
 *
 * @param activeCount - Number of active alerts.
 * @returns The number, or `99+` above 99.
 */
function formatBadge(activeCount: number): string {
  return activeCount > 99 ? '99+' : activeCount.toString()
}

/**
 * The bell of the low-stock alerts. Its badge shows the number of active alerts, asked for again
 * every 30 seconds while the tab is visible. It opens a panel with the newest alerts. Shown only
 * to roles that may handle alerts.
 *
 * @returns The bell and its panel.
 */
export function NotificationBell() {
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [isOpen, setOpen] = useState(false)
  const [panelPosition, setPanelPosition] = useState({ top: 0, left: 0 })
  const activeCount = useQuery(activeCountQuery()).data ?? 0

  useLayoutEffect(() => {
    if (!isOpen) {
      return
    }
    const bellBox = buttonRef.current?.getBoundingClientRect()
    if (bellBox) {
      setPanelPosition({
        top: bellBox.bottom + 6,
        left: Math.max(
          EDGE_GAP,
          Math.min(bellBox.left, window.innerWidth - PANEL_WIDTH - EDGE_GAP),
        ),
      })
    }
    panelRef.current?.focus()

    /**
     * Closes the panel on a press outside it.
     *
     * @param event - The pointer event.
     */
    function closeOutside(event: PointerEvent): void {
      const target = event.target as Node
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
    }
  }, [isOpen])

  /** Closes the panel and gives the focus back to the bell. */
  function closePanel(): void {
    setOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Notifications, ${activeCount.toString()} active`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => {
          setOpen((wasOpen) => !wasOpen)
        }}
        className="text-ink-muted hover:text-ink hover:bg-surface-sunken relative rounded-sm p-1.5"
      >
        <Icon name="bell" />
        {activeCount > 0 && (
          <span
            aria-hidden="true"
            className="bg-caution text-surface figure absolute -top-1 -right-1.5 min-w-4.5 rounded-sm px-1 text-center text-[0.6875rem] leading-4 font-semibold"
          >
            {formatBadge(activeCount)}
          </span>
        )}
      </button>
      {isOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Low-stock alerts"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              closePanel()
            }
          }}
          style={{ ...panelPosition, width: PANEL_WIDTH }}
          className="bg-surface border-line-strong shadow-overlay fixed z-50 flex max-h-[min(32rem,calc(100vh-4rem))] max-w-[calc(100vw-1rem)] flex-col rounded-md border"
        >
          <div className="flex items-baseline justify-between border-b px-4 py-3">
            <h2 className="font-serif font-semibold">Low-stock alerts</h2>
            <span className="text-ink-muted text-xs">{activeCount} active</span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-4 py-1">
            <ActiveAlertList
              limit={PANEL_ALERT_COUNT}
              onNavigate={() => {
                setOpen(false)
              }}
            />
          </div>
          <div className="border-t px-4 py-2">
            <Link
              to="/notifications"
              onClick={() => {
                setOpen(false)
              }}
              className="text-accent underline-offset-4 hover:underline"
            >
              All notifications
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
