import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DataTable, type TableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import {
  categoryListQuery,
  deleteCategory,
  refreshCategories,
} from '@/features/categories/categories.api'
import type { Category } from '@/features/categories/categories.types'
import { CategoryFormDialog } from '@/features/categories/category-form-dialog'

/**
 * The categories of the catalog; administrators and managers can change them.
 *
 * @returns The page.
 */
export function CategoriesPage() {
  const canManage = useAuth().allows('manageCategories')
  const queryClient = useQueryClient()
  const showToast = useToast()
  const categoryList = useQuery(categoryListQuery())
  // `null` stands for a new category, `undefined` for a closed dialog
  const [editedCategory, setEditedCategory] = useState<Category | null>()
  const [doomedCategory, setDoomedCategory] = useState<Category>()

  /**
   * Deletes a category and reloads the list, also when the server refuses.
   *
   * @param category - The category to delete.
   * @returns A promise that rejects if the category cannot be deleted.
   */
  async function confirmDeletion(category: Category): Promise<void> {
    try {
      await deleteCategory(category.id)
      showToast('Category deleted')
    } finally {
      await refreshCategories(queryClient)
    }
  }

  const columns: TableColumn<Category>[] = [
    {
      header: 'Name',
      renderCell: (category) => <span className="font-medium">{category.name}</span>,
      className: 'w-1/3 wrap-anywhere',
    },
    {
      header: 'Description',
      renderCell: (category) => category.description ?? <span className="text-ink-subtle">—</span>,
      className: 'wrap-anywhere',
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      isActions: true,
      renderCell: (category) => (
        <div className="flex justify-end gap-4">
          <Button
            variant="link"
            aria-label={`Edit ${category.name}`}
            onClick={() => {
              setEditedCategory(category)
            }}
          >
            Edit
          </Button>
          <Button
            variant="danger-link"
            aria-label={`Delete ${category.name}`}
            onClick={() => {
              setDoomedCategory(category)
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
        setEditedCategory(null)
      }}
    >
      New category
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Categories"
        description="Groups the products of the catalog."
        actions={newButton}
      />
      <div className="flex min-h-60 flex-1 flex-col pb-6">
        <DataTable
          label="Categories"
          columns={columns}
          rows={categoryList.data}
          rowKey={(category) => category.id}
          loadError={categoryList.error}
          onRetry={() => void categoryList.refetch()}
          emptyState={
            <EmptyState title="No categories yet">
              A product needs a category, so create one first.
            </EmptyState>
          }
        />
      </div>
      {editedCategory !== undefined && (
        <CategoryFormDialog
          category={editedCategory}
          onClose={() => {
            setEditedCategory(undefined)
          }}
        />
      )}
      {doomedCategory && (
        <ConfirmDialog
          title="Delete category"
          confirmLabel="Delete category"
          isDestructive
          onConfirm={() => confirmDeletion(doomedCategory)}
          onClose={() => {
            setDoomedCategory(undefined)
          }}
        >
          Delete “{doomedCategory.name}”? This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  )
}
