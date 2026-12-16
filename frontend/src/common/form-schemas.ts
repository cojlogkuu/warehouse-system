import { z } from 'zod'
import { MIN_PASSWORD_LENGTH } from '@/common/constants'

/** Maximum size of a password in UTF-8 bytes. */
const MAX_PASSWORD_BYTES = 72

/** A non-negative amount of money, the same rule as in the backend. */
const MONEY_PATTERN = /^\d{1,12}(\.\d{1,2})?$/

/** A non-negative quantity, the same rule as in the backend. */
const QUANTITY_PATTERN = /^\d{1,11}(\.\d{1,3})?$/

/**
 * Tells whether a password is small enough for the server.
 *
 * @param password - Password as typed.
 * @returns Whether it fits the byte limit.
 */
function fitsByteLimit(password: string): boolean {
  return new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES
}

/**
 * Describes a text that must not be empty.
 *
 * @param maxLength - Largest accepted number of characters.
 * @param requiredMessage - Message shown when the field is empty.
 * @returns The schema; the parsed text is trimmed.
 */
export function requiredText(maxLength: number, requiredMessage: string) {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(maxLength, `Use at most ${maxLength.toString()} characters`)
}

/**
 * Describes a text that may be left empty.
 *
 * @param maxLength - Largest accepted number of characters.
 * @returns The schema; the parsed text is trimmed.
 */
export function optionalText(maxLength: number) {
  return z.string().trim().max(maxLength, `Use at most ${maxLength.toString()} characters`)
}

/** An e-mail address that must be given. */
export const emailAddress = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Enter an e-mail address')
  .pipe(z.email('Enter a valid e-mail address'))

/** A password that is about to be set. */
export const newPassword = z
  .string()
  .refine(
    (password) => Array.from(password).length >= MIN_PASSWORD_LENGTH,
    `Use at least ${MIN_PASSWORD_LENGTH.toString()} characters`,
  )
  .refine(fitsByteLimit, `The password is longer than ${MAX_PASSWORD_BYTES.toString()} bytes`)

/** A password that is only compared with the stored one. */
export const existingPassword = z
  .string()
  .min(1, 'Enter the password')
  .refine(fitsByteLimit, `The password is longer than ${MAX_PASSWORD_BYTES.toString()} bytes`)

/** An amount of money kept as a decimal string. */
export const moneyAmount = z
  .string()
  .trim()
  .regex(MONEY_PATTERN, 'Enter an amount such as 12.50 (no sign, at most 2 decimal places)')

/** A quantity kept as a decimal string. */
export const quantityAmount = z
  .string()
  .trim()
  .regex(QUANTITY_PATTERN, 'Enter a quantity such as 3.5 (no sign, at most 3 decimal places)')

/**
 * Turns an empty optional field into the value the API stores for "nothing".
 *
 * @param typedText - Content of the field.
 * @returns The text, or `null` if it is empty.
 */
export function toNullableText(typedText: string): string | null {
  return typedText === '' ? null : typedText
}

/**
 * Keeps only the properties the user has changed, for a `PATCH` request.
 *
 * @param payload - All values of the form, ready to be sent.
 * @param dirtyFields - Fields the form reports as changed.
 * @returns The changed properties.
 */
export function pickDirtyFields<Payload extends object>(
  payload: Payload,
  dirtyFields: Partial<Record<keyof Payload, unknown>>,
): Partial<Payload> {
  const changedEntries = Object.entries(payload).filter(
    ([fieldName]) => dirtyFields[fieldName as keyof Payload] === true,
  )
  return Object.fromEntries(changedEntries) as Partial<Payload>
}
