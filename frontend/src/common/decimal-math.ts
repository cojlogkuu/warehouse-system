/** Decimal places of an amount of money. */
const MONEY_SCALE = 2

/** Decimal places of a quantity. */
const QUANTITY_SCALE = 3

/** A decimal number in plain notation, possibly negative. */
const DECIMAL_PATTERN = /^(-?)(\d+)(?:\.(\d+))?$/

/**
 * Reads a decimal string as a whole number of its smallest unit, so that it can be calculated
 * with exactly. Nothing passes through a floating-point number.
 *
 * @param decimalText - Decimal string such as `12.5`.
 * @param scale - Decimal places of the unit; the text must not have more.
 * @returns The scaled number (`12.5` at scale 2 is `1250n`), or `null` if the text is no decimal
 * of that scale.
 */
function parseScaledDecimal(decimalText: string, scale: number): bigint | null {
  const match = DECIMAL_PATTERN.exec(decimalText.trim())
  if (!match) {
    return null
  }
  const [, sign = '', wholePart = '0', fraction = ''] = match
  if (fraction.length > scale) {
    return null
  }
  const magnitude = BigInt(wholePart + fraction.padEnd(scale, '0'))
  return sign === '-' ? -magnitude : magnitude
}

/**
 * Writes a scaled whole number as a decimal string.
 *
 * @param scaledNumber - Number of the smallest unit.
 * @param scale - Decimal places of the unit.
 * @returns The decimal string, for example `12.50`.
 */
function formatScaledDecimal(scaledNumber: bigint, scale: number): string {
  const isNegative = scaledNumber < 0n
  const digits = (isNegative ? -scaledNumber : scaledNumber).toString().padStart(scale + 1, '0')
  const wholePart = digits.slice(0, digits.length - scale)
  const fraction = digits.slice(digits.length - scale)
  return `${isNegative ? '-' : ''}${wholePart}.${fraction}`
}

/**
 * Calculates the amount of a document line the way the server does: quantity times unit price,
 * rounded half up to cents.
 *
 * @param quantityText - Quantity with at most 3 decimal places.
 * @param unitPriceText - Unit price with at most 2 decimal places.
 * @returns The amount with 2 decimal places, or `null` if either input is not a valid decimal.
 */
export function computeLineAmount(quantityText: string, unitPriceText: string): string | null {
  const quantity = parseScaledDecimal(quantityText, QUANTITY_SCALE)
  const unitPrice = parseScaledDecimal(unitPriceText, MONEY_SCALE)
  if (quantity === null || unitPrice === null) {
    return null
  }
  // The product has 5 decimal places; 3 of them are rounded away
  const exactAmount = quantity * unitPrice
  const divisor = 10n ** BigInt(QUANTITY_SCALE)
  const half = divisor / 2n
  const magnitude = exactAmount < 0n ? -exactAmount : exactAmount
  const roundedMagnitude = (magnitude + half) / divisor
  return formatScaledDecimal(exactAmount < 0n ? -roundedMagnitude : roundedMagnitude, MONEY_SCALE)
}

/**
 * Adds amounts of money exactly.
 *
 * @param amountTexts - Amounts with at most 2 decimal places; invalid ones are skipped.
 * @returns The sum with 2 decimal places.
 */
export function sumMoneyAmounts(amountTexts: readonly string[]): string {
  const sum = amountTexts.reduce(
    (runningSum, amountText) => runningSum + (parseScaledDecimal(amountText, MONEY_SCALE) ?? 0n),
    0n,
  )
  return formatScaledDecimal(sum, MONEY_SCALE)
}
