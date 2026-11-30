import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/icon'

/** Props of a page header. */
interface PageHeaderProps {
  /** Title of the page. */
  title: string
  /** One line below the title. */
  description?: ReactNode
  /** Actions on the right, the primary one last. */
  actions?: ReactNode
  /** Where the page was reached from. */
  backLink?: { label: string; to: string }
}

/**
 * Top of every page: serif title, one line of context and the primary action on the right.
 *
 * @param props - Texts, actions and an optional way back.
 * @returns The header.
 */
export function PageHeader({ title, description, actions, backLink }: PageHeaderProps) {
  return (
    <header className="border-line-strong mb-4 border-b pb-4">
      {backLink && (
        <Link
          to={backLink.to}
          className="text-accent mb-2 inline-flex items-center gap-1 underline-offset-4 hover:underline"
        >
          <Icon name="back" />
          {backLink.label}
        </Link>
      )}
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-title font-serif font-semibold wrap-anywhere">{title}</h1>
          {description && <p className="text-ink-muted mt-1">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>
    </header>
  )
}
