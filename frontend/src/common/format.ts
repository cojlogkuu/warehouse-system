/** Decimal places of an amount of money. */
const MONEY_SCALE = 2

/** Decimal places of a quantity. */
const QUANTITY_SCALE = 3

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })
const timestampFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/**
 * Joins the class names that apply.
 *
 * @param classNames - Class names; `false`, `null` and `undefined` are skipped.
 * @returns The class attribute.
 */
export function joinClassNames(...classNames: (string | false | null | undefined)[]): string {
  return classNames.filter(Boolean).join(' ')
}

/**
 * Formats a decimal string for reading, without converting it to a floating-point number.
 *
 * @param decimalText - Decimal string of the API, possibly negative.
 * @param scale - Number of decimal places to show.
 * @returns The number with grouped thousands and a fixed number of decimal places.
 */
function formatDecimal(decimalText: string, scale: number): string {
  const [wholePart = '0', fraction = ''] = decimalText.split('.')
  const groupedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${groupedWhole}.${fraction.padEnd(scale, '0')}`
}

/**
 * Formats an amount of money.
 *
 * @param amountText - Decimal string of the API.
 * @returns The amount with two decimal places.
 */
export function formatMoney(amountText: string): string {
  return formatDecimal(amountText, MONEY_SCALE)
}

/**
 * Formats a quantity.
 *
 * @param quantityText - Decimal string of the API.
 * @returns The quantity with three decimal places.
 */
export function formatQuantity(quantityText: string): string {
  return formatDecimal(quantityText, QUANTITY_SCALE)
}

/**
 * Formats the day of a moment in the time zone of the browser.
 *
 * @param isoTimestamp - Timestamp of the API.
 * @returns The date, for example `30 Nov 2026`.
 */
export function formatDate(isoTimestamp: string): string {
  return dateFormat.format(new Date(isoTimestamp))
}

/**
 * Formats a moment in the time zone of the browser.
 *
 * @param isoTimestamp - Timestamp of the API.
 * @returns The date and time.
 */
export function formatTimestamp(isoTimestamp: string): string {
  return timestampFormat.format(new Date(isoTimestamp))
}
