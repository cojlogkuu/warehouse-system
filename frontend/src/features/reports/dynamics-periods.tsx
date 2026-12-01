import { formatCalendarDate, formatQuantity } from '@/common/format'
import { QuantityBar } from '@/features/reports/quantity-bar'
import type { DynamicsRow, ReportGranularity, ReportPeriod } from '@/features/reports/reports.types'

/** Classes of a header cell of the breakdown. */
const HEADER_CLASS_NAME = 'caption-label border-line-strong border-b px-3 py-1.5'

/** Classes of a number cell of the breakdown. */
const NUMBER_CLASS_NAME = 'figure border-b px-3 py-1.5 align-top'

/**
 * Tells whether a period covers a whole calendar month.
 *
 * @param period - First and last day of the period.
 * @returns Whether it runs from the first to the last day of one month.
 */
function isWholeMonth(period: ReportPeriod): boolean {
  const [yearText = '', monthText = '', dayText = ''] = period.end.split('-')
  // Day 0 of the next month is the last day of this one; only numbers, no time zone
  const lastDay = new Date(Number(yearText), Number(monthText), 0).getDate()
  return (
    period.start.endsWith('-01') &&
    period.start.slice(0, 7) === period.end.slice(0, 7) &&
    Number(dayText) === lastDay
  )
}

/**
 * Names a period of the report.
 *
 * @param period - First and last day of the period.
 * @param granularity - Length of the periods.
 * @returns For example `3 Nov 2026`, `2 Nov 2026 – 8 Nov 2026` or `Nov 2026`.
 */
function formatPeriod(period: ReportPeriod, granularity: ReportGranularity): string {
  if (granularity === 'DAY' || period.start === period.end) {
    return formatCalendarDate(period.start)
  }
  if (granularity === 'MONTH' && isWholeMonth(period)) {
    const startText = formatCalendarDate(period.start)
    return startText.slice(startText.indexOf(' ') + 1)
  }
  return `${formatCalendarDate(period.start)} – ${formatCalendarDate(period.end)}`
}

/** Props of the per-period breakdown. */
interface DynamicsPeriodsProps {
  /** The product row of the report. */
  dynamicsRow: DynamicsRow
  /** Periods of the report, in the same order as the row's periods. */
  periods: ReportPeriod[]
  /** Length of the periods. */
  granularity: ReportGranularity
}

/**
 * The movements of one product per period, each with a thin bar that compares it with the
 * largest movement of the product in the range. A negative value is a cancellation in that
 * period.
 *
 * @param props - The row, the periods and their length.
 * @returns The breakdown table.
 */
export function DynamicsPeriods({ dynamicsRow, periods, granularity }: DynamicsPeriodsProps) {
  const largestQuantity = Math.max(
    0,
    ...dynamicsRow.periods.flatMap((period) =>
      [period.receipts, period.shipments, period.writeOffs].map((quantityText) =>
        Math.abs(Number(quantityText)),
      ),
    ),
  )
  return (
    <div className="max-h-96 overflow-auto">
      <table
        aria-label={`Movements of ${dynamicsRow.product.name} by period`}
        className="text-table w-full border-separate border-spacing-0"
      >
        <thead>
          <tr>
            <th scope="col" className={`${HEADER_CLASS_NAME} text-left`}>
              Period
            </th>
            <th scope="col" className={`${HEADER_CLASS_NAME} text-right`}>
              Receipts
            </th>
            <th scope="col" className={`${HEADER_CLASS_NAME} text-right`}>
              Shipments
            </th>
            <th scope="col" className={`${HEADER_CLASS_NAME} text-right`}>
              Write-offs
            </th>
            <th scope="col" className={`${HEADER_CLASS_NAME} text-right`}>
              Closing
            </th>
          </tr>
        </thead>
        <tbody>
          {dynamicsRow.periods.map((productPeriod, periodIndex) => {
            const period = periods[periodIndex] ?? {
              start: productPeriod.start,
              end: productPeriod.start,
            }
            return (
              <tr key={productPeriod.start}>
                <td className="border-b px-3 py-1.5 align-top whitespace-nowrap">
                  {formatPeriod(period, granularity)}
                </td>
                <td className={NUMBER_CLASS_NAME}>
                  <QuantityBar
                    quantityText={productPeriod.receipts}
                    largestQuantity={largestQuantity}
                    tone="positive"
                  />
                </td>
                <td className={NUMBER_CLASS_NAME}>
                  <QuantityBar
                    quantityText={productPeriod.shipments}
                    largestQuantity={largestQuantity}
                    tone="caution"
                  />
                </td>
                <td className={NUMBER_CLASS_NAME}>
                  <QuantityBar
                    quantityText={productPeriod.writeOffs}
                    largestQuantity={largestQuantity}
                    tone="critical"
                  />
                </td>
                <td className={`${NUMBER_CLASS_NAME} text-right`}>
                  {formatQuantity(productPeriod.closingQuantity)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
