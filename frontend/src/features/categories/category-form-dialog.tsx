import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { optionalText, requiredText, toNullableText } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { FormDialog } from '@/components/form-dialog'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import { refreshCategories, saveCategory } from '@/features/categories/categories.api'
import type { Category } from '@/features/categories/categories.types'

const categorySchema = z.object({
  name: requiredText(100, 'Enter a name'),
  description: optionalText(1000),
})

/** Props of the category dialog. */
interface CategoryFormDialogProps {
  /** The category to change; `null` for a new one. */
  category: Category | null
  /** Closes the dialog. */
  onClose: () => void
}

/**
 * Creates or edits a category.
 *
 * @param props - The category and the close handler.
 * @returns The dialog.
 */
export function CategoryFormDialog({ category, onClose }: CategoryFormDialogProps) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const form = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '' },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: ({ name, description }) =>
      saveCategory({ name, description: toNullableText(description) }, category?.id),
    onSaved: async () => {
      await refreshCategories(queryClient)
      showToast(category ? 'Category saved' : 'Category created')
      onClose()
    },
    fieldMessages: { name: /category with this name/i },
  })
  const { errors } = form.formState

  return (
    <FormDialog
      title={category ? 'Edit category' : 'New category'}
      submitLabel={category ? 'Save changes' : 'Create category'}
      onSubmit={submitForm}
      onClose={onClose}
      isBusy={isSaving}
      errorMessage={formError}
    >
      <TextField {...form.register('name')} label="Name" isRequired error={errors.name?.message} />
      <TextArea
        {...form.register('description')}
        label="Description"
        error={errors.description?.message}
      />
    </FormDialog>
  )
}
