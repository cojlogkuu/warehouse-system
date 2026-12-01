import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { DEFAULT_PAGE_SIZE, DOCUMENT_STATUS_LABELS, REASON_LABELS } from '@/common/constants'
import {
  formatCalendarDate,
  formatMoney,
  formatTimestamp,
  todayCalendarDate,
} from '@/common/format'
import { placeFilterErrors } from '@/common/form-errors'
import { pickOption, toPageNumber, toPageSize, useListParams } from '@/common/use-list-params'
import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { Pagination } from '@/components/pagination'
import { SelectField } from '@/components/select-field'
import { TextField } from '@/components/text-field'
import { useAuth } from '@/features/auth/use-auth'
import { counterpartyListQuery } from '@/features/counterparties/counterparties.api'
import { DocumentStatusTag } from '@/features/documents/document-status-tag'
import { documentListQuery } from '@/features/documents/documents.api'
import { DOCUMENT_TYPE_RULES } from '@/features/documents/documents.constants'
import type {
  DocumentSortField,
  DocumentStatus,
  DocumentSummary,
  DocumentType,
} from '@/features/documents/documents.types'

const SORT_FIELDS: readonly DocumentSortField[] = [
  'documentDate',
  'number',
  'createdAt',
  'postedAt',
]

const STATUSES: readonly DocumentStatus[] = ['DRAFT', 'POSTED', 'CANCELLED']

const DEFAULT_PARAMS = {
  status: '',
  counterpartyId: '',
  from: '',
  to: '',
  sortBy: 'documentDate',
  sortOrder: 'desc',
  page: '1',
  pageSize: DEFAULT_PAGE_SIZE.toString(),
}

/** Messages of the API about each date filter. */
const DATE_PATTERNS = { from: /^from /, to: /^to / }

/** Props of the document list. */
interface DocumentsPageProps {
  /** Type of the listed documents. */
  documentType: DocumentType
}

/**
 * The documents of one type, newest first, with filters by status, counterparty and date. The
 * filters, order and page are kept in the address.
 *
 * @param props - The document type.
 * @returns The page.
 */
export function DocumentsPage({ documentType }: DocumentsPageProps) {
  const rules = DOCUMENT_TYPE_RULES[documentType]
  const canEdit = useAuth().allows('editDrafts')
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const sortBy = pickOption(listParams.sortBy, SORT_FIELDS, 'documentDate')
  const sortOrder = pickOption(listParams.sortOrder, ['asc', 'desc'], 'desc')
  const page = toPageNumber(listParams.page)
  const pageSize = toPageSize(listParams.pageSize)
  const status = STATUSES.find((knownStatus) => knownStatus === listParams.status)
  const hasCounterparty = rules.counterpartyLabel !== null
  const counterpartyList = useQuery({
    ...counterpartyListQuery({}),
    enabled: hasCounterparty,
  })
  const counterpartyOptions =
    counterpartyList.data?.filter((counterparty) =>
      rules.counterpartyTypes.includes(counterparty.type),
    ) ?? []
  const documentPage = useQuery(
    documentListQuery({
      type: documentType,
      status,
      counterpartyId: (hasCounterparty && listParams.counterpartyId) || undefined,
      from: listParams.from || undefined,
      to: listParams.to || undefined,
      page,
      pageSize,
      sortBy,
      sortOrder,
    }),
  )
  const { fieldErrors, listError } = placeFilterErrors(documentPage.error, DATE_PATTERNS)
  const total = documentPage.data?.total ?? 0
  const today = todayCalendarDate()

  const columns: TableColumn<DocumentSummary>[] = [
    {
      header: 'Number',
      sortKey: 'number',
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
      header: 'Date',
      sortKey: 'documentDate',
      className: 'whitespace-nowrap',
      renderCell: (summary) => formatCalendarDate(summary.documentDate),
    },
    hasCounterparty
      ? {
          header: rules.counterpartyLabel ?? '',
          className: 'min-w-48 wrap-anywhere',
          renderCell: (summary) =>
            summary.counterparty?.name ?? <span className="text-ink-muted">Not chosen</span>,
        }
      : {
          header: 'Reason',
          renderCell: (summary) =>
            summary.writeOffReason ? (
              REASON_LABELS[summary.writeOffReason]
            ) : (
              <span className="text-ink-muted">Not chosen</span>
            ),
        },
    { header: 'Lines', isNumeric: true, renderCell: (summary) => summary.lineCount },
  ]
  if (rules.priceRule !== 'none') {
    columns.push({
      header: 'Total',
      isNumeric: true,
      renderCell: (summary) => formatMoney(summary.totalAmount),
    })
  }
  columns.push(
    { header: 'Status', renderCell: (summary) => <DocumentStatusTag status={summary.status} /> },
    {
      header: 'Posted',
      sortKey: 'postedAt',
      className: 'whitespace-nowrap',
      renderCell: (summary) =>
        summary.postedAt ? (
          formatTimestamp(summary.postedAt)
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    {
      header: 'Created',
      sortKey: 'createdAt',
      className: 'whitespace-nowrap',
      renderCell: (summary) => formatTimestamp(summary.createdAt),
    },
  )

  const isPastEnd = total > 0 && documentPage.data?.items.length === 0
  const isFiltered = Boolean(
    status ?? (listParams.counterpartyId || listParams.from || listParams.to),
  )

  return (
    <>
      <PageHeader
        title={rules.listTitle}
        description={rules.listDescription}
        actions={
          canEdit && (
            <ButtonLink variant="primary" to={`${rules.listPath}/new`}>
              New {rules.documentName}
            </ButtonLink>
          )
        }
      />
      <FilterBar>
        <SelectField
          label="Status"
          fieldClassName="w-36"
          value={status ?? ''}
          onChange={(event) => {
            changeListParams({ status: event.target.value })
          }}
        >
          <option value="">Any status</option>
          {STATUSES.map((knownStatus) => (
            <option key={knownStatus} value={knownStatus}>
              {DOCUMENT_STATUS_LABELS[knownStatus]}
            </option>
          ))}
        </SelectField>
        {hasCounterparty && (
          <SelectField
            label={rules.counterpartyLabel ?? ''}
            fieldClassName="w-56"
            value={listParams.counterpartyId}
            onChange={(event) => {
              changeListParams({ counterpartyId: event.target.value })
            }}
          >
            <option value="">Anyone</option>
            {counterpartyOptions.map((counterparty) => (
              <option key={counterparty.id} value={counterparty.id}>
                {counterparty.name}
                {counterparty.isActive ? '' : ' (inactive)'}
              </option>
            ))}
          </SelectField>
        )}
        <TextField
          label="Date from"
          type="date"
          fieldClassName="w-40"
          max={today}
          value={listParams.from}
          error={fieldErrors.from}
          onChange={(event) => {
            changeListParams({ from: event.target.value })
          }}
        />
        <TextField
          label="Date to"
          type="date"
          fieldClassName="w-40"
          max={today}
          value={listParams.to}
          error={fieldErrors.to}
          onChange={(event) => {
            changeListParams({ to: event.target.value })
          }}
        />
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label={rules.listTitle}
          columns={columns}
          rows={documentPage.data?.items}
          rowKey={(summary) => summary.id}
          loadError={listError}
          onRetry={() => void documentPage.refetch()}
          isStale={documentPage.isPlaceholderData}
          sorting={{
            sortBy,
            sortOrder,
            onSortChange: (nextSortBy, nextOrder) => {
              changeListParams({ sortBy: nextSortBy, sortOrder: nextOrder })
            },
          }}
          emptyState={
            isPastEnd ? (
              <EmptyState
                title="This page is empty"
                action={
                  <Button
                    onClick={() => {
                      changeListParams({ page: '1' })
                    }}
                  >
                    Go to the first page
                  </Button>
                }
              >
                The list has become shorter.
              </EmptyState>
            ) : isFiltered ? (
              <EmptyState title={`No ${rules.listTitle.toLowerCase()} found`}>
                Change the filters to see more.
              </EmptyState>
            ) : (
              <EmptyState
                title={`No ${rules.listTitle.toLowerCase()} yet`}
                action={
                  canEdit && (
                    <ButtonLink to={`${rules.listPath}/new`}>New {rules.documentName}</ButtonLink>
                  )
                }
              >
                A {rules.documentName} starts as a draft and changes stock once it is posted.
              </EmptyState>
            )
          }
        />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={(nextPage) => {
            changeListParams({ page: nextPage.toString() })
          }}
          onPageSizeChange={(nextSize) => {
            changeListParams({ pageSize: nextSize.toString() })
          }}
        />
      </div>
    </>
  )
}
