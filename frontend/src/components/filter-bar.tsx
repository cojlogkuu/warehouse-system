import type { ReactNode } from 'react'

/** Props of a filter bar. */
interface FilterBarProps {
  /** The filter controls. */
  children: ReactNode
}

/**
 * Row of filters above a list.
 *
 * @param props - The controls.
 * @returns The bar.
 */
export function FilterBar({ children }: FilterBarProps) {
  return (
    <div role="search" className="mb-4 flex flex-wrap items-end gap-3">
      {children}
    </div>
  )
}
