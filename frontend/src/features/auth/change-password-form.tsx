import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { MIN_PASSWORD_LENGTH } from '@/common/constants'
import { existingPassword, newPassword } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { Button } from '@/components/button'
import { FormError } from '@/components/form-error'
import { TextField } from '@/components/text-field'
import { changeOwnPassword } from '@/features/auth/auth.api'

const passwordSchema = z
  .object({
    currentPassword: existingPassword,
    newPassword,
    confirmation: z.string(),
  })
  .refine((passwords) => passwords.newPassword === passwords.confirmation, {
    path: ['confirmation'],
    message: 'The passwords do not match',
  })

/**
 * Changes the own password. All sessions end with it, so the login page follows.
 *
 * @returns The form.
 */
export function ChangePasswordForm() {
  const form = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmation: '' },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: ({ currentPassword, newPassword: chosenPassword }) =>
      changeOwnPassword({ currentPassword, newPassword: chosenPassword }),
    onSaved: () => undefined,
    fieldMessages: { currentPassword: /current password/i },
  })
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={submitForm} className="flex flex-col gap-4">
      <FormError message={formError} />
      <TextField
        {...form.register('currentPassword')}
        label="Current password"
        type="password"
        autoComplete="current-password"
        isRequired
        error={errors.currentPassword?.message}
      />
      <TextField
        {...form.register('newPassword')}
        label="New password"
        type="password"
        autoComplete="new-password"
        isRequired
        hint={`At least ${MIN_PASSWORD_LENGTH.toString()} characters. You will have to log in again.`}
        error={errors.newPassword?.message}
      />
      <TextField
        {...form.register('confirmation')}
        label="Repeat the new password"
        type="password"
        autoComplete="new-password"
        isRequired
        error={errors.confirmation?.message}
      />
      <div className="flex justify-end">
        <Button type="submit" variant="primary" isBusy={isSaving}>
          {isSaving ? 'Saving…' : 'Change password'}
        </Button>
      </div>
    </form>
  )
}
