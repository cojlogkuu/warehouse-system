import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { MIN_PASSWORD_LENGTH, QUERY_KEYS, ROLE_LABELS, ROLES } from '@/common/constants'
import { emailAddress, newPassword, requiredText } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { CheckboxField } from '@/components/checkbox-field'
import { FormDialog } from '@/components/form-dialog'
import { SelectField } from '@/components/select-field'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import { useAuth } from '@/features/auth/use-auth'
import { createUser, updateUser } from '@/features/users/users.api'
import type { User } from '@/features/users/users.types'

const accountFields = {
  email: emailAddress,
  fullName: requiredText(200, 'Enter the full name'),
  role: z.enum(ROLES),
  isActive: z.boolean(),
}
const newUserSchema = z.object({ ...accountFields, password: newPassword })
// An existing account keeps its password; it is reset in its own dialog
const editedUserSchema = z.object({ ...accountFields, password: z.string() })

/** Props of the user dialog. */
interface UserFormDialogProps {
  /** The user to change; `null` for a new one. */
  user: User | null
  /** Closes the dialog. */
  onClose: () => void
}

/**
 * Creates a user with an initial password, or edits the account of an existing one.
 *
 * @param props - The user and the close handler.
 * @returns The dialog.
 */
export function UserFormDialog({ user, onClose }: UserFormDialogProps) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const { profile } = useAuth()
  const form = useForm({
    resolver: zodResolver(user ? editedUserSchema : newUserSchema),
    defaultValues: {
      email: user?.email ?? '',
      fullName: user?.fullName ?? '',
      role: user?.role ?? 'ACCOUNTANT',
      isActive: user?.isActive ?? true,
      password: '',
    },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: ({ email, fullName, role, isActive, password }) =>
      user
        ? updateUser(user.id, { email, fullName, role, isActive })
        : createUser({ email, fullName, role, password }),
    onSaved: async (savedUser) => {
      showToast(user ? 'User saved' : 'User created')
      onClose()
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users })
      // A change of the own account shows in the navigation and in what is allowed
      if (savedUser.id === profile?.id) {
        await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.session })
      }
    },
    fieldMessages: { email: /e-mail address already exists/i },
  })
  const { errors } = form.formState

  return (
    <FormDialog
      title={user ? 'Edit user' : 'New user'}
      submitLabel={user ? 'Save changes' : 'Create user'}
      onSubmit={submitForm}
      onClose={onClose}
      isBusy={isSaving}
      errorMessage={formError}
    >
      <TextField
        {...form.register('fullName')}
        label="Full name"
        isRequired
        error={errors.fullName?.message}
      />
      <TextField
        {...form.register('email')}
        label="E-mail"
        type="email"
        autoComplete="off"
        isRequired
        error={errors.email?.message}
      />
      <SelectField
        {...form.register('role')}
        label="Role"
        isRequired
        hint={user ? 'A new role ends the sessions of the user.' : undefined}
        error={errors.role?.message}
      >
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {ROLE_LABELS[role]}
          </option>
        ))}
      </SelectField>
      {user ? (
        <CheckboxField
          {...form.register('isActive')}
          label="Account is active"
          hint="A deactivated user cannot log in."
        />
      ) : (
        <TextField
          {...form.register('password')}
          label="Initial password"
          type="password"
          autoComplete="new-password"
          isRequired
          hint={`At least ${MIN_PASSWORD_LENGTH.toString()} characters`}
          error={errors.password?.message}
        />
      )}
    </FormDialog>
  )
}
