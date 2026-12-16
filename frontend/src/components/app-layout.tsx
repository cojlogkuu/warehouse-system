import { useState } from 'react'
import { Outlet } from 'react-router'
import { joinClassNames } from '@/common/format'
import { Button } from '@/components/button'
import { Icon } from '@/components/icon'
import { SideNav } from '@/components/side-nav'
import { useAuth } from '@/features/auth/use-auth'
import { NotificationBell } from '@/features/notifications/notification-bell'

/**
 * Frame of every page after login: navigation on the left, the page on the right. On narrow
 * screens the navigation opens over the page from a menu button.
 *
 * @returns The layout around the current route.
 */
export function AppLayout() {
  const [isMenuOpen, setMenuOpen] = useState(false)
  const { allows } = useAuth()

  /** Closes the menu of a narrow screen. */
  function closeMenu(): void {
    setMenuOpen(false)
  }

  return (
    <div
      className="flex h-screen flex-col lg:flex-row"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          closeMenu()
        }
      }}
    >
      <header className="bg-surface border-line-strong flex items-center gap-3 border-b px-4 py-2 lg:hidden">
        <Button
          size="small"
          aria-expanded={isMenuOpen}
          onClick={() => {
            setMenuOpen((wasOpen) => !wasOpen)
          }}
        >
          <Icon name="menu" />
          Menu
        </Button>
        <span className="font-serif font-semibold">Warehouse</span>
        {allows('handleNotifications') && (
          <span className="ml-auto">
            <NotificationBell />
          </span>
        )}
      </header>
      {isMenuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={closeMenu}
          className="bg-ink/45 fixed inset-0 z-30 lg:hidden"
        />
      )}
      <div
        className={joinClassNames(
          isMenuOpen ? 'shadow-overlay fixed inset-y-0 left-0 z-40 flex' : 'hidden',
          'lg:static lg:flex lg:shadow-none',
        )}
      >
        <SideNav onNavigate={closeMenu} />
      </div>
      <main className="relative min-h-0 min-w-0 flex-1 overflow-auto">
        <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-6 pt-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
