import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ROLE_LABELS, ROLES, SEARCH_DELAY_MS } from '@/common/constants'
import { formatDate } from '@/common/format'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { toActiveFilter, useListParams } from '@/common/use-list-params'
import { ActiveTag } from '@/components/active-tag'
import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilterBar } from '@/components/filter-bar'
import { PageHeader } from '@/components/page-header'
import { SearchField } from '@/components/search-field'
import { SelectField } from '@/components/select-field'
import { StatusFilter } from '@/components/status-filter'
import { Tag } from '@/components/tag'
import { useAuth } from '@/features/auth/use-auth'
import { ResetPasswordDialog } from '@/features/users/reset-password-dialog'
import { UserFormDialog } from '@/features/users/user-form-dialog'
import { userListQuery } from '@/features/users/users.api'
import type { User } from '@/features/users/users.types'

const DEFAULT_PARAMS = { search: '', role: '', status: 'active' }

/**
 * The user accounts, for administrators.
 *
 * @returns The page.
 */
export function UsersPage() {
  const { profile } = useAuth()
  const [listParams, changeListParams] = useListParams(DEFAULT_PARAMS)
  const searchTerm = useDebouncedValue(listParams.search, SEARCH_DELAY_MS).trim()
  const userList = useQuery(
    userListQuery({
      search: searchTerm || undefined,
      role: ROLES.find((role) => role === listParams.role),
      isActive: toActiveFilter(listParams.status),
    }),
  )
  // `null` stands for a new user, `undefined` for a closed dialog
  const [editedUser, setEditedUser] = useState<User | null>()
  const [resetUser, setResetUser] = useState<User>()

  const columns: TableColumn<User>[] = [
    {
      header: 'Name and e-mail',
      className: 'min-w-64 wrap-anywhere',
      renderCell: (user) => (
        <>
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{user.fullName}</span>
            {user.id === profile?.id && <Tag tone="accent">You</Tag>}
          </span>
          <span className="text-ink-muted block text-xs">{user.email}</span>
        </>
      ),
    },
    { header: 'Role', renderCell: (user) => ROLE_LABELS[user.role] },
    { header: 'Status', renderCell: (user) => <ActiveTag isActive={user.isActive} /> },
    {
      header: 'Changed',
      renderCell: (user) => formatDate(user.updatedAt),
      className: 'whitespace-nowrap',
    },
    {
      header: 'Actions',
      isActions: true,
      renderCell: (user) => (
        <div className="flex justify-end gap-4">
          <Button
            variant="link"
            aria-label={`Edit ${user.fullName}`}
            onClick={() => {
              setEditedUser(user)
            }}
          >
            Edit
          </Button>
          <span className="flex w-28 justify-end">
            {user.id === profile?.id ? (
              // The own password is changed with the current one, on the account page
              <ButtonLink variant="link" to="/account">
                My password
              </ButtonLink>
            ) : (
              <Button
                variant="link"
                aria-label={`Reset password of ${user.fullName}`}
                onClick={() => {
                  setResetUser(user)
                }}
              >
                Reset password
              </Button>
            )}
          </span>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Users"
        description="Accounts and their roles."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditedUser(null)
            }}
          >
            New user
          </Button>
        }
      />
      <FilterBar>
        <SearchField
          placeholder="Name or e-mail"
          searchText={listParams.search}
          onSearch={(search) => {
            changeListParams({ search })
          }}
        />
        <SelectField
          label="Role"
          fieldClassName="w-44"
          value={listParams.role}
          onChange={(event) => {
            changeListParams({ role: event.target.value })
          }}
        >
          <option value="">Any role</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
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
          label="Users"
          columns={columns}
          rows={userList.data}
          rowKey={(user) => user.id}
          loadError={userList.error}
          onRetry={() => void userList.refetch()}
          isStale={userList.isPlaceholderData}
          emptyState={<EmptyState title="No users found">Change the filters.</EmptyState>}
        />
      </div>
      {editedUser !== undefined && (
        <UserFormDialog
          user={editedUser}
          onClose={() => {
            setEditedUser(undefined)
          }}
        />
      )}
      {resetUser && (
        <ResetPasswordDialog
          user={resetUser}
          onClose={() => {
            setResetUser(undefined)
          }}
        />
      )}
    </>
  )
}
