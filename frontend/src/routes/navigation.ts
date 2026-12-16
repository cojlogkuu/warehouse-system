import type { Capability } from '@/common/permissions'

/** An entry of the side navigation. */
export interface NavigationLink {
  /** Text of the entry. */
  label: string
  /** Page it opens. */
  path: string
  /** Capability a user needs to see it. */
  capability: Capability
  /** Whether it is active only on its own address, not on the addresses below it. */
  isExact?: boolean
}

/** Entries that belong together. */
export interface NavigationGroup {
  /** Caption above the entries. */
  caption: string
  /** The entries. */
  links: NavigationLink[]
}

/** The side navigation. A user sees the entries of their capabilities only. */
export const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    caption: 'Overview',
    links: [{ label: 'Dashboard', path: '/', capability: 'viewStock', isExact: true }],
  },
  {
    caption: 'Warehouse',
    links: [
      { label: 'Stock', path: '/stock', capability: 'viewStock' },
      { label: 'Movements', path: '/movements', capability: 'viewStock' },
      { label: 'Notifications', path: '/notifications', capability: 'handleNotifications' },
    ],
  },
  {
    caption: 'Documents',
    links: [
      { label: 'Receipts', path: '/receipts', capability: 'viewDocuments' },
      { label: 'Shipments', path: '/shipments', capability: 'viewDocuments' },
      { label: 'Write-offs', path: '/write-offs', capability: 'viewDocuments' },
    ],
  },
  {
    caption: 'Reports',
    links: [
      { label: 'Stock on a date', path: '/reports/stock-on-date', capability: 'viewStockReports' },
      {
        label: 'Movement dynamics',
        path: '/reports/movement-dynamics',
        capability: 'viewStockReports',
      },
      { label: 'Valuation', path: '/reports/valuation', capability: 'viewValuation' },
    ],
  },
  {
    caption: 'Catalog',
    links: [
      { label: 'Products', path: '/products', capability: 'viewCatalog' },
      { label: 'Categories', path: '/categories', capability: 'viewCatalog' },
      { label: 'Units of measure', path: '/units', capability: 'viewCatalog' },
      { label: 'Counterparties', path: '/counterparties', capability: 'viewCatalog' },
    ],
  },
  {
    caption: 'Administration',
    links: [
      { label: 'Users', path: '/users', capability: 'manageUsers' },
      { label: 'Settings', path: '/settings', capability: 'manageSettings' },
    ],
  },
]
