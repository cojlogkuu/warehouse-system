import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import { UnitFormDialog } from '@/features/units/unit-form-dialog'
import { deleteUnit, refreshUnits, unitListQuery } from '@/features/units/units.api'
import type { Unit } from '@/features/units/units.types'

/**
 * The units of measure; only administrators can change them.
 *
 * @returns The page.
 */
export function UnitsPage() {
  const canManage = useAuth().allows('manageUnits')
  const queryClient = useQueryClient()
  const showToast = useToast()
  const unitList = useQuery(unitListQuery())
  // `null` stands for a new unit, `undefined` for a closed dialog
  const [editedUnit, setEditedUnit] = useState<Unit | null>()
  const [doomedUnit, setDoomedUnit] = useState<Unit>()

  /**
   * Deletes a unit and reloads the list, also when the server refuses.
   *
   * @param unit - The unit to delete.
   * @returns A promise that rejects if the unit cannot be deleted.
   */
  async function confirmDeletion(unit: Unit): Promise<void> {
    try {
      await deleteUnit(unit.id)
      showToast('Unit deleted')
    } finally {
      await refreshUnits(queryClient)
    }
  }

  const columns: TableColumn<Unit>[] = [
    {
      header: 'Code',
      renderCell: (unit) => <span className="font-mono">{unit.code}</span>,
      className: 'w-48 wrap-anywhere',
    },
    { header: 'Name', renderCell: (unit) => unit.name, className: 'wrap-anywhere' },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      isActions: true,
      renderCell: (unit) => (
        <div className="flex justify-end gap-4">
          <Button
            variant="link"
            aria-label={`Edit ${unit.name}`}
            onClick={() => {
              setEditedUnit(unit)
            }}
          >
            Edit
          </Button>
          <Button
            variant="danger-link"
            aria-label={`Delete ${unit.name}`}
            onClick={() => {
              setDoomedUnit(unit)
            }}
          >
            Delete
          </Button>
        </div>
      ),
    })
  }

  const newButton = canManage && (
    <Button
      variant="primary"
      onClick={() => {
        setEditedUnit(null)
      }}
    >
      New unit
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Units of measure"
        description="What quantities are counted in."
        actions={newButton}
      />
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Units of measure"
          columns={columns}
          rows={unitList.data}
          rowKey={(unit) => unit.id}
          loadError={unitList.error}
          onRetry={() => void unitList.refetch()}
          emptyState={
            <EmptyState title="No units yet">
              A product needs a unit of measure before it can be created.
            </EmptyState>
          }
        />
      </div>
      {editedUnit !== undefined && (
        <UnitFormDialog
          unit={editedUnit}
          onClose={() => {
            setEditedUnit(undefined)
          }}
        />
      )}
      {doomedUnit && (
        <ConfirmDialog
          title="Delete unit"
          confirmLabel="Delete unit"
          isDestructive
          onConfirm={() => confirmDeletion(doomedUnit)}
          onClose={() => {
            setDoomedUnit(undefined)
          }}
        >
          Delete “{doomedUnit.name}”? This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  )
}
