import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { toApiError } from '@/api/api-error'

/**
 * Server messages that concern a field although they do not start with its name, by field.
 */
export type FieldMessages<Values extends FieldValues> = Partial<Record<Path<Values>, RegExp>>

/** Finds the field of a server message, or `undefined` if it concerns no single field. */
export type FieldLocator<Values extends FieldValues> = (message: string) => Path<Values> | undefined

/**
 * Removes the property path from a validation message shown next to its field.
 *
 * @param message - Message of the server, starting with the path.
 * @param propertyPath - The path at its start.
 * @returns The rest of the message, starting with a capital letter.
 */
function describeAtField(message: string, propertyPath: string): string {
  const rest = message.slice(propertyPath.length).trim()
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : message
}

/**
 * Shows a rejected request in its form: each message at the field it concerns, the rest in the
 * banner of the form.
 *
 * @param error - Error of the request.
 * @param form - The form that sent the request.
 * @param fieldMessages - Messages that belong to a field.
 * @param locateField - Finds the field of a message whose field depends on its content, such as
 * a line number.
 */
export function applyServerErrors<Values extends FieldValues, Context, Output>(
  error: unknown,
  form: UseFormReturn<Values, Context, Output>,
  fieldMessages: FieldMessages<Values> = {},
  locateField?: FieldLocator<Values>,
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
    const fieldName = matchedField ?? locateField?.(message) ?? namedField
    if (fieldName) {
      // Next to its field the path is redundant: "lines.2.quantity must be ..." -> "Must be ..."
      const fieldText =
        fieldName === namedField && !matchedField ? describeAtField(message, leadingWord) : message
      byField.set(fieldName, [...(byField.get(fieldName) ?? []), fieldText])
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

/** Where the messages of a rejected list query belong. */
export interface FilterErrors<Name extends string> {
  /** Message per filter field. */
  fieldErrors: Partial<Record<Name, string>>
  /** The error left for the list itself, or `null` if there is none. */
  listError: Error | null
}

/**
 * Places the messages of a rejected list query at the filter fields they concern, so that a wrong
 * date is explained next to that date. The list then only says that filters need correcting.
 *
 * @param error - Error of the query, if any.
 * @param fieldPatterns - Pattern of the messages of each filter field.
 * @returns Messages by field and the error left for the list.
 */
export function placeFilterErrors<Name extends string>(
  error: Error | null,
  fieldPatterns: Readonly<Record<Name, RegExp>>,
): FilterErrors<Name> {
  if (!error) {
    return { fieldErrors: {}, listError: null }
  }
  const apiError = toApiError(error)
  if (apiError.kind !== 'validation') {
    return { fieldErrors: {}, listError: error }
  }
  const fieldErrors: Partial<Record<Name, string>> = {}
  let isFullyPlaced = apiError.serverMessages.length > 0
  for (const message of apiError.serverMessages) {
    const fieldName = (Object.keys(fieldPatterns) as Name[]).find((name) =>
      fieldPatterns[name].test(message),
    )
    if (fieldName) {
      fieldErrors[fieldName] = [fieldErrors[fieldName], message].filter(Boolean).join('. ')
    } else {
      isFullyPlaced = false
    }
  }
  return {
    fieldErrors,
    listError: isFullyPlaced ? new Error('Correct the filters marked above.') : error,
  }
}
