import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { DOCUMENT_TYPE_LABELS, REASON_LABELS } from '@/common/constants'
import { formatCalendarDate, formatMoney, formatTimestamp } from '@/common/format'
import { DataTable, type TableColumn } from '@/components/data-table'
import type { DocumentSummary } from '@/features/documents/documents.types'

/** Props of the short document table. */
interface DocumentSummaryTableProps {
  /** Accessible name of the table. */
  label: string
  /** Documents, or `undefined` while they are unknown. */
  summaries: DocumentSummary[] | undefined
  /** Why they could not be loaded. */
  loadError: Error | null
  /** Loads them again. */
  onRetry: () => void
  /** Shown when there are none. */
  emptyState: ReactNode
  /** Which moment the time column shows. */
  timeColumn: 'createdAt' | 'postedAt'
}

/**
 * A short table of documents of every type for the overview: number, type, date, counterparty or
 * reason, total and the time it was created or posted.
 *
 * @param props - Documents, their state and the time column.
 * @returns The table.
 */
export function DocumentSummaryTable({
  label,
  summaries,
  loadError,
  onRetry,
  emptyState,
  timeColumn,
}: DocumentSummaryTableProps) {
  const columns: TableColumn<DocumentSummary>[] = [
    {
      header: 'Number',
      className: 'whitespace-nowrap',
      renderCell: (summary) => (
        <Link
          to={`/documents/${summary.id}`}
          className="text-accent font-mono font-medium underline-offset-4 hover:underline"
        >
          {summary.number}
        </Link>
      ),
    },
    {
      header: 'Type',
      className: 'whitespace-nowrap',
      renderCell: (summary) => DOCUMENT_TYPE_LABELS[summary.type],
    },
    {
      header: 'Date',
      className: 'whitespace-nowrap',
      renderCell: (summary) => formatCalendarDate(summary.documentDate),
    },
    {
      header: 'Counterparty or reason',
      className: 'min-w-40 wrap-anywhere',
      renderCell: (summary) =>
        summary.counterparty?.name ??
        (summary.writeOffReason ? (
          REASON_LABELS[summary.writeOffReason]
        ) : (
          <span className="text-ink-muted">Not chosen</span>
        )),
    },
    { header: 'Lines', isNumeric: true, renderCell: (summary) => summary.lineCount },
    {
      header: 'Total',
      isNumeric: true,
      renderCell: (summary) =>
        summary.type === 'WRITE_OFF' ? (
          <span className="text-ink-muted">—</span>
        ) : (
          formatMoney(summary.totalAmount)
        ),
    },
    {
      header: timeColumn === 'postedAt' ? 'Posted' : 'Created',
      className: 'whitespace-nowrap',
      renderCell: (summary) => {
        const moment = timeColumn === 'postedAt' ? summary.postedAt : summary.createdAt
        return moment ? formatTimestamp(moment) : '—'
      },
    },
  ]
  return (
    <DataTable
      label={label}
      columns={columns}
      rows={summaries}
      rowKey={(summary) => summary.id}
      loadError={loadError}
      onRetry={onRetry}
      emptyState={emptyState}
    />
  )
}
