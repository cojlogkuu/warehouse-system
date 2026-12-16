import type { ReactNode } from 'react'

/** Props of an empty state. */
interface EmptyStateProps {
  /** Small caption above the title, such as an error code. */
  caption?: string
  /** What there is none of. */
  title: string
  /** One sentence on why, or what to do. */
  children?: ReactNode
  /** A button or link that helps. */
  action?: ReactNode
}

/**
 * Shown where content would be when there is none.
 *
 * @param props - Caption, title, explanation and an optional action.
 * @returns The message.
 */
export function EmptyState({ caption, title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      {caption && <p className="caption-label">{caption}</p>}
      <p className="text-section font-serif">{title}</p>
      {children && <p className="text-ink-muted max-w-md">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
