import { useMutation } from '@tanstack/react-query'
import type { BaseSyntheticEvent } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { applyServerErrors, type FieldLocator, type FieldMessages } from '@/common/form-errors'

/** What a form needs to save itself. */
interface SaveFormOptions<Values extends FieldValues, Output, Saved> {
  /** The form. */
  form: UseFormReturn<Values, unknown, Output>
  /** Sends the checked values to the server. */
  saveValues: (formValues: Output) => Promise<Saved>
  /** Runs after the server has accepted the values. */
  onSaved: (saved: Saved) => unknown
  /** Server messages that belong to a field. */
  fieldMessages?: FieldMessages<Values>
  /** Finds the field of messages whose field depends on their content. */
  locateField?: FieldLocator<Values>
}

/**
 * Connects a form with the request that saves it: validation first, then the request, and the
 * answer of a rejected request placed in the form.
 *
 * @param options - The form and its request.
 * @returns The submit handler, whether a request is running and the message of the banner.
 */
export function useSaveForm<Values extends FieldValues, Output, Saved>({
  form,
  saveValues,
  onSaved,
  fieldMessages,
  locateField,
}: SaveFormOptions<Values, Output, Saved>) {
  const saving = useMutation({
    mutationFn: saveValues,
    onSuccess: onSaved,
    onError: (error) => {
      applyServerErrors(error, form, fieldMessages, locateField)
    },
  })
  /**
   * Validates the form and saves it.
   *
   * @param event - Submit event of the form.
   */
  function submitForm(event: BaseSyntheticEvent): void {
    void form.handleSubmit((formValues) => {
      saving.mutate(formValues)
    })(event)
  }
  return {
    submitForm,
    isSaving: saving.isPending,
    formError: form.formState.errors.root?.message,
  }
}
