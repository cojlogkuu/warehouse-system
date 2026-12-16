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

/** Short month names of the calendar dates shown to the user. */
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

/**
 * Formats a calendar date of the API. The text is split rather than parsed, so that no time zone
 * can move it to the previous or next day.
 *
 * @param calendarDate - Date as `YYYY-MM-DD`.
 * @returns The date, for example `30 Nov 2026`; the input itself if it has another form.
 */
export function formatCalendarDate(calendarDate: string): string {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(calendarDate)
  const monthIndex = Number(dateMatch?.[2]) - 1
  if (!dateMatch || !(monthIndex >= 0 && monthIndex < MONTH_NAMES.length)) {
    return calendarDate
  }
  const [, yearText = '', , dayText = ''] = dateMatch
  return `${Number(dayText).toString()} ${MONTH_NAMES[monthIndex]} ${yearText}`
}

/**
 * Writes a local day as a calendar date.
 *
 * @param localDay - Any moment of the day, in the time zone of the browser.
 * @returns The date as `YYYY-MM-DD`.
 */
function toCalendarDate(localDay: Date): string {
  const monthText = (localDay.getMonth() + 1).toString().padStart(2, '0')
  const dayText = localDay.getDate().toString().padStart(2, '0')
  return `${localDay.getFullYear().toString()}-${monthText}-${dayText}`
}

/**
 * Tells today's date in the time zone of the browser.
 *
 * @returns The date as `YYYY-MM-DD`.
 */
export function todayCalendarDate(): string {
  return toCalendarDate(new Date())
}

/**
 * Tells the first day of the current month in the time zone of the browser.
 *
 * @returns The date as `YYYY-MM-DD`.
 */
export function monthStartDate(): string {
  const today = new Date()
  return toCalendarDate(new Date(today.getFullYear(), today.getMonth(), 1))
}

/**
 * Formats a signed quantity of the ledger with an explicit sign.
 *
 * @param quantityText - Decimal string of the API, possibly negative.
 * @returns The quantity, for example `+5.000` or `−3.000` (with a typographic minus).
 */
export function formatSignedQuantity(quantityText: string): string {
  const isNegative = quantityText.startsWith('-')
  const formatted = formatQuantity(isNegative ? quantityText.slice(1) : quantityText)
  if (/^[0.,]+$/.test(formatted)) {
    return formatted
  }
  return `${isNegative ? '−' : '+'}${formatted}`
}
