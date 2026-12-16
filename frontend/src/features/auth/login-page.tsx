import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import type { SessionEndReason } from '@/api/session-tokens'
import { emailAddress, existingPassword } from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { Button } from '@/components/button'
import { FormError } from '@/components/form-error'
import { TextField } from '@/components/text-field'
import { useAuth } from '@/features/auth/use-auth'
import { SessionRestoreScreen } from '@/routes/session-restore-screen'

const loginSchema = z.object({ email: emailAddress, password: existingPassword })

/** Explanations shown above the form after a session has ended. */
const END_NOTICES: Record<SessionEndReason, string> = {
  expired: 'Your session has ended. Please log in again.',
  'logged-out': 'You have logged out.',
  'password-changed': 'Password changed. Log in with the new password.',
}

/**
 * Reads the page the visitor wanted before being sent to the login.
 *
 * @param locationState - State of the current history entry.
 * @returns A path of this application.
 */
function readReturnPath(locationState: unknown): string {
  const returnTo =
    typeof locationState === 'object' && locationState !== null && 'returnTo' in locationState
      ? locationState.returnTo
      : null
  return typeof returnTo === 'string' ? returnTo : '/'
}

/**
 * The login form. A visitor who is already logged in is sent on.
 *
 * @returns The page.
 */
export function LoginPage() {
  const { profile, endReason, logIn } = useAuth()
  const location = useLocation()
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: logIn,
    onSaved: () => undefined,
  })
  const { errors } = form.formState

  if (profile === undefined) {
    return <SessionRestoreScreen />
  }
  if (profile) {
    return <Navigate to={readReturnPath(location.state)} replace />
  }
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="bg-surface border-line-strong w-full max-w-sm rounded-md border p-8">
        <p className="caption-label">Warehouse Inventory System</p>
        <h1 className="text-title mt-1 mb-6 border-b pb-4 font-serif font-semibold">Log in</h1>
        {endReason && !formError && (
          <p
            role="status"
            className="border-accent/40 bg-accent-soft text-accent mb-4 rounded-sm border px-3 py-2"
          >
            {END_NOTICES[endReason]}
          </p>
        )}
        <form noValidate onSubmit={submitForm} className="flex flex-col gap-4">
          <FormError message={formError} />
          <TextField
            {...form.register('email')}
            label="E-mail"
            type="email"
            autoComplete="username"
            autoFocus
            error={errors.email?.message}
          />
          <TextField
            {...form.register('password')}
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
          />
          <Button type="submit" variant="primary" isBusy={isSaving} className="mt-2">
            {isSaving ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
