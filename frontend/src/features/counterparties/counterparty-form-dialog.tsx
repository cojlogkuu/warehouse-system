import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { COUNTERPARTY_TYPE_LABELS, COUNTERPARTY_TYPES } from '@/common/constants'
import { optionalText, requiredText, toNullableText } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { FormDialog } from '@/components/form-dialog'
import { SelectField } from '@/components/select-field'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import {
  refreshCounterparties,
  saveCounterparty,
} from '@/features/counterparties/counterparties.api'
import type { Counterparty } from '@/features/counterparties/counterparties.types'

/** An e-mail address that may be left empty. */
const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (typedEmail) => typedEmail === '' || z.email().safeParse(typedEmail).success,
    'Enter a valid e-mail address',
  )

const counterpartySchema = z.object({
  name: requiredText(200, 'Enter a name'),
  type: z.enum(COUNTERPARTY_TYPES),
  taxId: optionalText(50),
  email: optionalEmail,
  phone: optionalText(50),
  address: optionalText(500),
})

/** Props of the counterparty dialog. */
interface CounterpartyFormDialogProps {
  /** The counterparty to change; `null` for a new one. */
  counterparty: Counterparty | null
  /** Closes the dialog. */
  onClose: () => void
}

/**
 * Creates or edits a supplier or customer.
 *
 * @param props - The counterparty and the close handler.
 * @returns The dialog.
 */
export function CounterpartyFormDialog({ counterparty, onClose }: CounterpartyFormDialogProps) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const form = useForm({
    resolver: zodResolver(counterpartySchema),
    defaultValues: {
      name: counterparty?.name ?? '',
      type: counterparty?.type ?? 'SUPPLIER',
      taxId: counterparty?.taxId ?? '',
      email: counterparty?.email ?? '',
      phone: counterparty?.phone ?? '',
      address: counterparty?.address ?? '',
    },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: ({ name, type, taxId, email, phone, address }) =>
      saveCounterparty(
        {
          name,
          type,
          taxId: toNullableText(taxId),
          email: toNullableText(email),
          phone: toNullableText(phone),
          address: toNullableText(address),
        },
        counterparty?.id,
      ),
    onSaved: async () => {
      await refreshCounterparties(queryClient)
      showToast(counterparty ? 'Counterparty saved' : 'Counterparty created')
      onClose()
    },
    fieldMessages: { taxId: /tax number already exists/i },
  })
  const { errors } = form.formState

  return (
    <FormDialog
      title={counterparty ? 'Edit counterparty' : 'New counterparty'}
      submitLabel={counterparty ? 'Save changes' : 'Create counterparty'}
      onSubmit={submitForm}
      onClose={onClose}
      isBusy={isSaving}
      errorMessage={formError}
      isWide
    >
      <TextField
        {...form.register('name')}
        label="Name"
        isRequired
        fieldClassName="sm:col-span-2"
        error={errors.name?.message}
      />
      <SelectField {...form.register('type')} label="Type" isRequired error={errors.type?.message}>
        {COUNTERPARTY_TYPES.map((type) => (
          <option key={type} value={type}>
            {COUNTERPARTY_TYPE_LABELS[type]}
          </option>
        ))}
      </SelectField>
      <TextField {...form.register('taxId')} label="Tax number" error={errors.taxId?.message} />
      <TextField
        {...form.register('email')}
        label="E-mail"
        type="email"
        error={errors.email?.message}
      />
      <TextField
        {...form.register('phone')}
        label="Phone"
        type="tel"
        error={errors.phone?.message}
      />
      <TextArea
        {...form.register('address')}
        label="Address"
        fieldClassName="sm:col-span-2"
        error={errors.address?.message}
      />
    </FormDialog>
  )
}
