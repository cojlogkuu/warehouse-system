import { Link } from 'react-router'
import { REASON_LABELS } from '@/common/constants'
import { formatCalendarDate, formatMoney, formatQuantity } from '@/common/format'
import { DataTable, type TableColumn } from '@/components/data-table'
import { DetailList } from '@/components/detail-list'
import { EmptyState } from '@/components/empty-state'
import { Panel } from '@/components/panel'
import { DOCUMENT_TYPE_RULES } from '@/features/documents/documents.constants'
import type { DocumentLine, StockDocument } from '@/features/documents/documents.types'

/** Props of the document view. */
interface DocumentViewProps {
  /** The document. */
  stockDocument: StockDocument
}

/**
 * A document as it was saved: header facts, the lines with their amounts and the total the server
 * calculated. Nothing can be changed here.
 *
 * @param props - The document.
 * @returns The panels.
 */
export function DocumentView({ stockDocument }: DocumentViewProps) {
  const rules = DOCUMENT_TYPE_RULES[stockDocument.type]
  const isPriced = rules.priceRule !== 'none'
  const columns: TableColumn<DocumentLine>[] = [
    { header: 'No', isNumeric: true, className: 'w-12', renderCell: (line) => line.lineNo },
    {
      header: 'SKU',
      className: 'font-mono whitespace-nowrap',
      renderCell: (line) => line.product.sku,
    },
    {
      header: 'Product',
      className: 'min-w-64 wrap-anywhere',
      renderCell: (line) => (
        <Link
          to={`/products/${line.product.id}`}
          className="text-accent underline-offset-4 hover:underline"
        >
          {line.product.name}
        </Link>
      ),
    },
    {
      header: 'Quantity',
      isNumeric: true,
      className: 'whitespace-nowrap',
      renderCell: (line) => (
        <>
          {formatQuantity(line.quantity)} <span className="text-ink-muted">{line.unitCode}</span>
        </>
      ),
    },
  ]
  if (isPriced) {
    columns.push(
      {
        header: rules.priceLabel,
        isNumeric: true,
        renderCell: (line) => (line.unitPrice ? formatMoney(line.unitPrice) : '—'),
      },
      {
        header: 'Amount',
        isNumeric: true,
        renderCell: (line) => (line.amount ? formatMoney(line.amount) : '—'),
      },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Header">
        <DetailList
          className="sm:grid-cols-3"
          entries={[
            { term: 'Document date', detail: formatCalendarDate(stockDocument.documentDate) },
            rules.counterpartyLabel === null
              ? {
                  term: 'Reason',
                  detail: stockDocument.writeOffReason
                    ? REASON_LABELS[stockDocument.writeOffReason]
                    : 'Not chosen',
                }
              : {
                  term: rules.counterpartyLabel,
                  detail: stockDocument.counterparty
                    ? `${stockDocument.counterparty.name}${stockDocument.counterparty.isActive ? '' : ' (inactive)'}`
                    : 'Not chosen',
                },
            { term: 'Lines', detail: stockDocument.lines.length },
            { term: 'Comment', detail: stockDocument.comment, isWide: true },
          ]}
        />
      </Panel>
      <Panel title="Lines">
        <div className="flex flex-col">
          <DataTable
            label="Lines"
            columns={columns}
            rows={stockDocument.lines}
            rowKey={(line) => line.id}
            loadError={null}
            onRetry={() => undefined}
            emptyState={<EmptyState title="No lines">This document has no lines.</EmptyState>}
          />
          {isPriced && (
            <p className="flex justify-end gap-4 pt-3">
              <span className="caption-label self-center">Total amount</span>
              <span className="figure text-section font-semibold">
                {formatMoney(stockDocument.totalAmount)}
              </span>
            </p>
          )}
        </div>
      </Panel>
    </div>
  )
}
