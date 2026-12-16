import { PAGE_SIZES } from '@/common/constants'
import { Button } from '@/components/button'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import { joinClassNames } from '@/common/format'

/** Props of the pagination. */
interface PaginationProps {
  /** Number of the shown page, starting with 1. */
  page: number
  /** Records per page. */
  pageSize: number
  /** Records on all pages. */
  total: number
  /** Opens another page. */
  onPageChange: (page: number) => void
  /** Changes the page size. */
  onPageSizeChange: (pageSize: number) => void
}

/**
 * Position in a paginated list: which records are shown, the page size and the way to the
 * neighbouring pages.
 *
 * @param props - Position, total and change handlers.
 * @returns The bar below the list, or nothing for an empty list.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  if (total === 0) {
    return null
  }
  const pageCount = Math.ceil(total / pageSize)
  const firstShown = (page - 1) * pageSize + 1
  const lastShown = Math.min(page * pageSize, total)
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <p aria-live="polite" className="text-ink-muted">
        {firstShown <= total
          ? `${firstShown.toString()}–${lastShown.toString()} of ${total.toString()}`
          : `${total.toString()} in total`}
      </p>
      <div className="flex items-center gap-4">
        <label className="text-ink-muted flex items-center gap-2 whitespace-nowrap">
          Rows per page
          <select
            value={pageSize}
            onChange={(event) => {
              onPageSizeChange(Number(event.target.value))
            }}
            className={joinClassNames(CONTROL_CLASS_NAME, 'h-8 w-20')}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <span className="text-ink-muted whitespace-nowrap">
          Page {page} of {pageCount}
        </span>
        <div className="flex gap-2">
          <Button
            size="small"
            disabled={page <= 1}
            onClick={() => {
              onPageChange(page - 1)
            }}
          >
            Previous
          </Button>
          <Button
            size="small"
            disabled={page >= pageCount}
            onClick={() => {
              onPageChange(page + 1)
            }}
          >
            Next
          </Button>
        </div>
      </div>
    </nav>
  )
}
