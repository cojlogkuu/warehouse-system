import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { formatTimestamp } from '@/common/format'
import { pickDirtyFields, requiredText } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { Button } from '@/components/button'
import { CheckboxField } from '@/components/checkbox-field'
import { FormError } from '@/components/form-error'
import { Panel } from '@/components/panel'
import { SelectField } from '@/components/select-field'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import { saveSettings, settingsQuery } from '@/features/settings/settings.api'
import type { Settings, ValuationMethod } from '@/features/settings/settings.types'

const VALUATION_LABELS: Record<ValuationMethod, string> = {
  FIFO: 'FIFO (first in, first out)',
  WEIGHTED_AVERAGE: 'Weighted average',
  LAST_PURCHASE_PRICE: 'Last purchase price',
}

const settingsSchema = z.object({
  companyName: requiredText(200, 'Enter the company name'),
  companyAddress: requiredText(500, 'Enter the company address'),
  defaultValuationMethod: z.enum(['FIFO', 'WEIGHTED_AVERAGE', 'LAST_PURCHASE_PRICE']),
  lowStockAlertsEnabled: z.boolean(),
})

/**
 * Takes the editable values of the settings.
 *
 * @param settings - The stored settings.
 * @returns The values of the form.
 */
function toFormValues(settings: Settings): z.infer<typeof settingsSchema> {
  return {
    companyName: settings.companyName,
    companyAddress: settings.companyAddress,
    defaultValuationMethod: settings.defaultValuationMethod,
    lowStockAlertsEnabled: settings.lowStockAlertsEnabled,
  }
}

/** Props of the settings form. */
interface SettingsFormProps {
  /** The stored settings. */
  settings: Settings
}

/**
 * Edits the company details, the default valuation method and the low-stock alerts.
 *
 * @param props - The stored settings.
 * @returns The form.
 */
export function SettingsForm({ settings }: SettingsFormProps) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const form = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: toFormValues(settings),
  })
  const { errors, dirtyFields, isDirty } = form.formState
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: (formValues) => saveSettings(pickDirtyFields(formValues, dirtyFields)),
    onSaved: (savedSettings) => {
      queryClient.setQueryData(settingsQuery().queryKey, savedSettings)
      form.reset(toFormValues(savedSettings))
      showToast('Settings saved')
    },
  })

  return (
    <form noValidate onSubmit={submitForm} className="flex max-w-3xl flex-col gap-4">
      <FormError message={formError} />
      <Panel title="Company">
        <div className="grid gap-4">
          <TextField
            {...form.register('companyName')}
            label="Company name"
            hint="Printed on invoices and acts"
            isRequired
            error={errors.companyName?.message}
          />
          <TextArea
            {...form.register('companyAddress')}
            label="Company address"
            isRequired
            error={errors.companyAddress?.message}
          />
        </div>
      </Panel>
      <Panel title="Stock">
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <SelectField
            {...form.register('defaultValuationMethod')}
            label="Default valuation method"
            hint="Used by the valuation report"
            error={errors.defaultValuationMethod?.message}
          >
            {Object.entries(VALUATION_LABELS).map(([method, label]) => (
              <option key={method} value={method}>
                {label}
              </option>
            ))}
          </SelectField>
          <CheckboxField
            {...form.register('lowStockAlertsEnabled')}
            label="Low-stock notifications"
            hint="Raise a notification when a product falls to its minimum."
            fieldClassName="sm:mt-6"
          />
        </div>
      </Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-muted text-xs">Last changed {formatTimestamp(settings.updatedAt)}</p>
        <div className="flex gap-2">
          <Button
            disabled={!isDirty || isSaving}
            onClick={() => {
              form.reset()
            }}
          >
            Discard changes
          </Button>
          <Button type="submit" variant="primary" disabled={!isDirty} isBusy={isSaving}>
            {isSaving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </div>
    </form>
  )
}
