import { formatQuantity } from '@/common/format'
import type { ProductPeriod } from '@/features/reports/reports.types'

/** Size of the drawing in pixels. */
const CHART_WIDTH = 120
const CHART_HEIGHT = 28

/** Inner margin, so that the line is not cut at the edges. */
const CHART_PADDING = 3

/** Props of the sparkline. */
interface ClosingSparklineProps {
  /** Quantity before the first period. */
  openingQuantity: string
  /** Periods in order; their closing quantities are drawn. */
  periods: ProductPeriod[]
  /** Unit of the quantities, for the description. */
  unitCode: string
}

/**
 * A small step line of the quantity on hand over the periods of the range: the opening quantity,
 * then the closing quantity of every period. The decimal strings are turned into numbers only to
 * place the points; the figures shown elsewhere stay exact.
 *
 * @param props - Opening quantity, the periods and the unit.
 * @returns The drawing with a text description for screen readers.
 */
export function ClosingSparkline({ openingQuantity, periods, unitCode }: ClosingSparklineProps) {
  const quantityTexts = [openingQuantity, ...periods.map((period) => period.closingQuantity)]
  const quantities = quantityTexts.map(Number)
  const lowest = Math.min(0, ...quantities)
  const highest = Math.max(...quantities)
  const span = highest - lowest || 1
  const stepWidth = (CHART_WIDTH - 2 * CHART_PADDING) / Math.max(quantities.length - 1, 1)
  const plotHeight = CHART_HEIGHT - 2 * CHART_PADDING

  /**
   * Places a quantity on the vertical axis.
   *
   * @param quantity - The quantity.
   * @returns Its y coordinate.
   */
  function toPlotY(quantity: number): number {
    return CHART_PADDING + plotHeight - ((quantity - lowest) / span) * plotHeight
  }

  // A step after each period: the quantity holds until the period's closing changes it
  const stepPoints = quantities.flatMap((quantity, index) => {
    const pointX = CHART_PADDING + index * stepWidth
    const previous = index > 0 ? quantities[index - 1] : undefined
    return previous === undefined
      ? [`${pointX.toFixed(1)},${toPlotY(quantity).toFixed(1)}`]
      : [
          `${pointX.toFixed(1)},${toPlotY(previous).toFixed(1)}`,
          `${pointX.toFixed(1)},${toPlotY(quantity).toFixed(1)}`,
        ]
  })
  const firstText = formatQuantity(quantityTexts[0] ?? '0')
  const lastText = formatQuantity(quantityTexts.at(-1) ?? '0')
  const description = `Quantity on hand from ${firstText} to ${lastText} ${unitCode} over ${periods.length.toString()} periods`

  return (
    <svg
      role="img"
      aria-label={description}
      width={CHART_WIDTH}
      height={CHART_HEIGHT}
      viewBox={`0 0 ${CHART_WIDTH.toString()} ${CHART_HEIGHT.toString()}`}
      className="block"
    >
      <title>{description}</title>
      <line
        x1={CHART_PADDING}
        x2={CHART_WIDTH - CHART_PADDING}
        y1={toPlotY(0)}
        y2={toPlotY(0)}
        className="stroke-line-strong"
        strokeWidth="1"
      />
      <polyline
        points={stepPoints.join(' ')}
        fill="none"
        className="stroke-accent"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
