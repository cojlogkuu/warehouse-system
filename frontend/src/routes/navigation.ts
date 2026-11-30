import type { Capability } from '@/common/permissions'

/** An entry of the side navigation. */
export interface NavigationLink {
  /** Text of the entry. */
  label: string
  /** Page it opens. */
  path: string
  /** Capability a user needs to see it. */
  capability: Capability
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
