import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { COUNTERPARTY_TYPE_LABELS, COUNTERPARTY_TYPES, SEARCH_DELAY_MS } from '@/common/constants'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { toActiveFilter, useListParams } from '@/common/use-list-params'
import { ActiveTag } from '@/components/active-tag'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { SearchField } from '@/components/search-field'
import { SelectField } from '@/components/select-field'
import { StatusFilter } from '@/components/status-filter'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import {
  counterpartyListQuery,
  refreshCounterparties,
  setCounterpartyActive,
} from '@/features/counterparties/counterparties.api'
import type { Counterparty } from '@/features/counterparties/counterparties.types'
import { CounterpartyFormDialog } from '@/features/counterparties/counterparty-form-dialog'

const DEFAULT_PARAMS = { search: '', type: '', status: 'active' }

/**
 * Suppliers and customers with filters; administrators and managers can change them.
 *
 * @returns The page.
 */
export function CounterpartiesPage() {
  const canManage = useAuth().allows('manageCounterparties')
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const searchTerm = useDebouncedValue(listParams.search, SEARCH_DELAY_MS).trim()
  const counterpartyList = useQuery(
    counterpartyListQuery({
      search: searchTerm || undefined,
      type: COUNTERPARTY_TYPES.find((type) => type === listParams.type),
      isActive: toActiveFilter(listParams.status),
    }),
  )
  // `null` stands for a new counterparty, `undefined` for a closed dialog
  const [editedCounterparty, setEditedCounterparty] = useState<Counterparty | null>()
  const [toggledCounterparty, setToggledCounterparty] = useState<Counterparty>()

  /**
   * Deactivates or restores a counterparty and reloads the list.
   *
   * @param counterparty - The counterparty to switch.
   * @returns A promise that rejects if the server refuses.
   */
  async function confirmToggle(counterparty: Counterparty): Promise<void> {
    try {
      await setCounterpartyActive(counterparty.id, !counterparty.isActive)
      showToast(counterparty.isActive ? 'Counterparty deactivated' : 'Counterparty reactivated')
    } finally {
      await refreshCounterparties(queryClient)
    }
  }

  const columns: TableColumn<Counterparty>[] = [
    {
      header: 'Name',
      className: 'min-w-56 wrap-anywhere',
      renderCell: (counterparty) => (
        <>
          <span className="font-medium">{counterparty.name}</span>
          {counterparty.address && (
            <span className="text-ink-muted block text-xs">{counterparty.address}</span>
          )}
        </>
      ),
    },
    {
      header: 'Type',
      className: 'whitespace-nowrap',
      renderCell: (counterparty) => COUNTERPARTY_TYPE_LABELS[counterparty.type],
    },
    {
      header: 'Tax number',
      renderCell: (counterparty) =>
        counterparty.taxId ? (
          <span className="font-mono">{counterparty.taxId}</span>
        ) : (
          <span className="text-ink-subtle">—</span>
        ),
      className: 'wrap-anywhere',
    },
    {
      header: 'Contact',
      className: 'min-w-52 wrap-anywhere',
      renderCell: ({ email, phone }) =>
        email || phone ? (
          <>
            {email && <span className="block">{email}</span>}
            {phone && <span className="block whitespace-nowrap">{phone}</span>}
          </>
        ) : (
          <span className="text-ink-subtle">—</span>
        ),
    },
    {
      header: 'Status',
      renderCell: (counterparty) => <ActiveTag isActive={counterparty.isActive} />,
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      isActions: true,
      renderCell: (counterparty) => (
        <div className="flex justify-end gap-4">
          <Button
            variant="link"
            aria-label={`Edit ${counterparty.name}`}
            onClick={() => {
              setEditedCounterparty(counterparty)
            }}
          >
            Edit
          </Button>
          <Button
            variant={counterparty.isActive ? 'danger-link' : 'link'}
            aria-label={`${counterparty.isActive ? 'Deactivate' : 'Reactivate'} ${counterparty.name}`}
            className="w-20 justify-end"
            onClick={() => {
              setToggledCounterparty(counterparty)
            }}
          >
            {counterparty.isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>
      ),
    })
  }

  return (
    <>
      <PageHeader
        title="Counterparties"
        description="Suppliers and customers."
        actions={
          canManage && (
            <Button
              variant="primary"
              onClick={() => {
                setEditedCounterparty(null)
              }}
            >
              New counterparty
            </Button>
          )
        }
      />
      <FilterBar>
        <SearchField
          placeholder="Name, tax number, e-mail, phone"
          searchText={listParams.search}
          onSearch={(search) => {
            changeListParams({ search })
          }}
        />
        <SelectField
          label="Type"
          fieldClassName="w-56"
          value={listParams.type}
          onChange={(event) => {
            changeListParams({ type: event.target.value })
          }}
        >
          <option value="">Any type</option>
          {COUNTERPARTY_TYPES.map((type) => (
            <option key={type} value={type}>
              {COUNTERPARTY_TYPE_LABELS[type]}
            </option>
          ))}
        </SelectField>
        <StatusFilter
          status={listParams.status}
          onStatusChange={(status) => {
            changeListParams({ status })
          }}
        />
      </FilterBar>
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Counterparties"
          columns={columns}
          rows={counterpartyList.data}
          rowKey={(counterparty) => counterparty.id}
          loadError={counterpartyList.error}
          onRetry={() => void counterpartyList.refetch()}
          isStale={counterpartyList.isPlaceholderData}
          emptyState={
            <EmptyState title="No counterparties found">
              Change the filters, or add a supplier or customer.
            </EmptyState>
          }
        />
      </div>
      {editedCounterparty !== undefined && (
        <CounterpartyFormDialog
          counterparty={editedCounterparty}
          onClose={() => {
            setEditedCounterparty(undefined)
          }}
        />
      )}
      {toggledCounterparty && (
        <ConfirmDialog
          title={
            toggledCounterparty.isActive ? 'Deactivate counterparty' : 'Reactivate counterparty'
          }
          confirmLabel={toggledCounterparty.isActive ? 'Deactivate' : 'Reactivate'}
          isDestructive={toggledCounterparty.isActive}
          onConfirm={() => confirmToggle(toggledCounterparty)}
          onClose={() => {
            setToggledCounterparty(undefined)
          }}
        >
          {toggledCounterparty.isActive
            ? `“${toggledCounterparty.name}” can no longer be chosen for products or new documents. Existing records keep it.`
            : `“${toggledCounterparty.name}” can be chosen again.`}
        </ConfirmDialog>
      )}
    </>
  )
}
