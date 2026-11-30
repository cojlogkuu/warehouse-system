import type { ReactNode } from 'react'
import { joinClassNames } from '@/common/format'

/** One named fact about a record. */
export interface DetailEntry {
  /** Name of the fact. */
  term: string
  /** The fact; a dash is shown if there is none. */
  detail: ReactNode
  /** Whether it takes the full width. */
  isWide?: boolean
}

/** Props of a list of details. */
interface DetailListProps {
  /** Facts to show. */
  entries: DetailEntry[]
  /** Classes of the grid, such as the number of columns. */
  className?: string
}

/**
 * Read-only view of a record as captions with their values.
 *
 * @param props - The facts and the classes of the grid.
 * @returns The description list.
 */
export function DetailList({ entries, className = 'sm:grid-cols-2' }: DetailListProps) {
  return (
    <dl className={joinClassNames('grid gap-x-8 gap-y-4', className)}>
      {entries.map(({ term, detail, isWide }) => (
        <div key={term} className={joinClassNames('min-w-0', isWide && 'col-span-full')}>
          <dt className="caption-label">{term}</dt>
          <dd className="mt-0.5 wrap-anywhere whitespace-pre-line">{detail ?? '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
