import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { MIN_PASSWORD_LENGTH } from '@/common/constants'
import { newPassword } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { FormDialog } from '@/components/form-dialog'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import { resetPassword } from '@/features/users/users.api'
import type { User } from '@/features/users/users.types'

const resetSchema = z
  .object({ password: newPassword, confirmation: z.string() })
  .refine((passwords) => passwords.password === passwords.confirmation, {
    path: ['confirmation'],
    message: 'The passwords do not match',
  })

/** Props of the password reset dialog. */
interface ResetPasswordDialogProps {
  /** Whose password is reset. */
  user: User
  /** Closes the dialog. */
  onClose: () => void
}

/**
 * Lets an administrator set a new password for another user.
 *
 * @param props - The user and the close handler.
 * @returns The dialog.
 */
export function ResetPasswordDialog({ user, onClose }: ResetPasswordDialogProps) {
  const showToast = useToast()
  const form = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmation: '' },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: ({ password }) => resetPassword(user.id, password),
    onSaved: () => {
      showToast('Password reset')
      onClose()
    },
  })
  const { errors } = form.formState

  return (
    <FormDialog
      title="Reset password"
      submitLabel="Set password"
      onSubmit={submitForm}
      onClose={onClose}
      isBusy={isSaving}
      errorMessage={formError}
    >
      <p className="text-ink-muted wrap-anywhere">
        {user.fullName} will be signed out everywhere and has to log in with the new password.
      </p>
      <TextField
        {...form.register('password')}
        label="New password"
        type="password"
        autoComplete="new-password"
        isRequired
        hint={`At least ${MIN_PASSWORD_LENGTH.toString()} characters`}
        error={errors.password?.message}
      />
      <TextField
        {...form.register('confirmation')}
        label="Repeat the new password"
        type="password"
        autoComplete="new-password"
        isRequired
        error={errors.confirmation?.message}
      />
    </FormDialog>
  )
}
