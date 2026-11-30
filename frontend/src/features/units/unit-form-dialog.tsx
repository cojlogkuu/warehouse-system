import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { requiredText } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { FormDialog } from '@/components/form-dialog'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import { refreshUnits, saveUnit } from '@/features/units/units.api'
import type { Unit } from '@/features/units/units.types'

const unitSchema = z.object({
  code: requiredText(20, 'Enter a code'),
  name: requiredText(100, 'Enter a name'),
})

/** Props of the unit dialog. */
interface UnitFormDialogProps {
  /** The unit to change; `null` for a new one. */
  unit: Unit | null
  /** Closes the dialog. */
  onClose: () => void
}

/**
 * Creates or edits a unit of measure.
 *
 * @param props - The unit and the close handler.
 * @returns The dialog.
 */
export function UnitFormDialog({ unit, onClose }: UnitFormDialogProps) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const form = useForm({
    resolver: zodResolver(unitSchema),
    defaultValues: { code: unit?.code ?? '', name: unit?.name ?? '' },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: (formValues) => saveUnit(formValues, unit?.id),
    onSaved: async () => {
      await refreshUnits(queryClient)
      showToast(unit ? 'Unit saved' : 'Unit created')
      onClose()
    },
    fieldMessages: { code: /unit with this code/i, name: /unit with this name/i },
  })
  const { errors } = form.formState

  return (
    <FormDialog
      title={unit ? 'Edit unit' : 'New unit'}
      submitLabel={unit ? 'Save changes' : 'Create unit'}
      onSubmit={submitForm}
      onClose={onClose}
      isBusy={isSaving}
      errorMessage={formError}
    >
      <TextField
        {...form.register('code')}
        label="Code"
        hint="Short form shown next to quantities, for example kg"
        isRequired
        error={errors.code?.message}
      />
      <TextField {...form.register('name')} label="Name" isRequired error={errors.name?.message} />
    </FormDialog>
  )
}
