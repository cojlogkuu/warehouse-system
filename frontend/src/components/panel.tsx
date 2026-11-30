import type { ReactNode } from 'react'
import { joinClassNames } from '@/common/format'

/** Props of a panel. */
interface PanelProps {
  /** Serif title of the section. */
  title?: string
  /** Classes of the panel, such as a maximum width. */
  className?: string
  /** Content of the panel. */
  children: ReactNode
}

/**
 * A ruled surface that holds one section of a page.
 *
 * @param props - Title, classes and content.
 * @returns The section.
 */
export function Panel({ title, className, children }: PanelProps) {
  return (
    <section className={joinClassNames('bg-surface rounded-md border p-5', className)}>
      {title && (
        <h2 className="text-section mb-4 border-b pb-2 font-serif font-semibold">{title}</h2>
      )}
      {children}
    </section>
  )
}
