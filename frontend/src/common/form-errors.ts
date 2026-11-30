import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { toApiError } from '@/api/api-error'

/**
 * Server messages that concern a field although they do not start with its name, by field.
 */
export type FieldMessages<Values extends FieldValues> = Partial<Record<Path<Values>, RegExp>>

/**
 * Shows a rejected request in its form: each message at the field it concerns, the rest in the
 * banner of the form.
 *
 * @param error - Error of the request.
 * @param form - The form that sent the request.
 * @param fieldMessages - Messages that belong to a field.
 */
export function applyServerErrors<Values extends FieldValues, Context, Output>(
  error: unknown,
  form: UseFormReturn<Values, Context, Output>,
  fieldMessages: FieldMessages<Values> = {},
): void {
  const apiError = toApiError(error)
  const fieldNames = Object.keys(form.getValues())
  const patterns = Object.entries(fieldMessages) as [Path<Values>, RegExp][]
  const byField = new Map<Path<Values>, string[]>()
  const bannerMessages: string[] = []
  // Only the messages of a rejected value say something about a field
  const isRejectedValue = ['validation', 'conflict', 'unprocessable'].includes(apiError.kind)
  const rejections = isRejectedValue ? apiError.serverMessages : []

  for (const message of rejections) {
    const matchedField = patterns.find(([, pattern]) => pattern.test(message))?.[0]
    // Validation messages start with the path of the property, such as "name" or "lines.0.price"
    const [leadingWord = ''] = message.split(' ')
    const namedField =
      apiError.kind === 'validation' && fieldNames.includes(leadingWord.split('.')[0] ?? '')
        ? (leadingWord as Path<Values>)
        : undefined
    const fieldName = matchedField ?? namedField
    if (fieldName) {
      byField.set(fieldName, [...(byField.get(fieldName) ?? []), message])
    } else {
      bannerMessages.push(message)
    }
  }

  let shouldFocus = true
  for (const [fieldName, messages] of byField) {
    form.setError(fieldName, { type: 'server', message: messages.join('. ') }, { shouldFocus })
    shouldFocus = false
  }

  // Other failures are explained by the general message of their kind
  const bannerText = rejections.length > 0 ? bannerMessages.join('. ') : apiError.message
  if (bannerText) {
    form.setError('root', { type: 'server', message: bannerText })
  }
}
