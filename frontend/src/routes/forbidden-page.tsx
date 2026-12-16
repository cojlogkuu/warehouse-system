import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'

/**
 * The 403 page.
 *
 * @returns The page.
 */
export function ForbiddenPage() {
  return (
    <div className="py-10">
      <EmptyState
        caption="Error 403"
        title="You do not have access to this page"
        action={<ButtonLink to="/">Go to the start page</ButtonLink>}
      >
        Your role does not include it. Ask an administrator if you need it.
      </EmptyState>
    </div>
  )
}
