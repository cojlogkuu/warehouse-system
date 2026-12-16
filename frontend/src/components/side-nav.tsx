import { useMutation } from '@tanstack/react-query'
import { Link, NavLink } from 'react-router'
import { ROLE_LABELS } from '@/common/constants'
import { joinClassNames } from '@/common/format'
import { Button } from '@/components/button'
import { requestLogout } from '@/features/auth/auth.api'
import { useAuth } from '@/features/auth/use-auth'
import { NotificationBell } from '@/features/notifications/notification-bell'
import { NAVIGATION_GROUPS } from '@/routes/navigation'

/**
 * Builds the classes of a navigation entry.
 *
 * @param linkState - Whether the entry is the current page.
 * @returns The class attribute.
 */
function navClassName({ isActive }: { isActive: boolean }): string {
  return joinClassNames(
    'block border-l-2 py-1.5 pr-3 pl-4',
    isActive
      ? 'border-accent bg-accent-soft text-accent font-semibold'
      : 'hover:bg-surface-sunken border-transparent',
  )
}

/** Props of the side navigation. */
interface SideNavProps {
  /** Called when an entry is chosen, to close the menu of a narrow screen. */
  onNavigate: () => void
}

/**
 * The navigation on the left: the pages of the user by section, then the account and logout.
 *
 * @param props - Handler of a chosen entry.
 * @returns The navigation.
 */
export function SideNav({ onNavigate }: SideNavProps) {
  const { profile, allows } = useAuth()
  const logout = useMutation({ mutationFn: requestLogout })
  const groups = NAVIGATION_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter((link) => allows(link.capability)),
  })).filter((group) => group.links.length > 0)

  return (
    <div className="bg-surface border-line-strong flex w-54 flex-col overflow-y-auto border-r">
      <div className="mx-4 flex items-start justify-between gap-2 border-b py-4">
        <Link to="/" onClick={onNavigate} className="block">
          <span className="text-section block font-serif font-semibold">Warehouse</span>
          <span className="caption-label">Inventory ledger</span>
        </Link>
        {allows('handleNotifications') && <NotificationBell />}
      </div>
      <nav aria-label="Main" className="flex-1 py-3">
        {groups.map((group) => (
          <div key={group.caption} className="mb-4">
            <h2 className="caption-label mb-1 pl-4.5">{group.caption}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.path}>
                  <NavLink
                    to={link.path}
                    end={link.isExact ?? false}
                    onClick={onNavigate}
                    className={navClassName}
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {profile && (
        <div className="border-t py-3">
          <p className="px-4 font-medium wrap-anywhere">{profile.fullName}</p>
          <p className="caption-label mb-2 px-4">{ROLE_LABELS[profile.role]}</p>
          <NavLink to="/account" onClick={onNavigate} className={navClassName}>
            Account
          </NavLink>
          <Button
            variant="link"
            isBusy={logout.isPending}
            onClick={() => {
              logout.mutate()
            }}
            className="mt-1 pl-4.5"
          >
            Log out
          </Button>
        </div>
      )}
    </div>
  )
}
