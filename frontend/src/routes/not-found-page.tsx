import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'

/**
 * The 404 page.
 *
 * @returns The page.
 */
export function NotFoundPage() {
  return (
    <div className="py-10">
      <EmptyState
        caption="Error 404"
        title="Page not found"
        action={<ButtonLink to="/">Go to the start page</ButtonLink>}
      >
        There is nothing at this address.
      </EmptyState>
    </div>
  )
}
