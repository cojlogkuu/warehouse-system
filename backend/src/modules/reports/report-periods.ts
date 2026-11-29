import { BadRequestException } from '@nestjs/common'
import { formatCalendarDate, startOfLocalDay, startOfNextDay } from '../../common/calendar-dates'
import { ReportGranularity, type ReportPeriod } from './reports.types'

/** Largest number of periods one movement dynamics report may have (a year of days). */
export const MAX_REPORT_PERIODS = 366

/**
 * Returns the last day of the period that contains a day: the day itself, the Sunday of its
 * ISO week (weeks start on Monday) or the last day of its month.
 *
 * @param day - Local midnight of the day.
 * @param granularity - Length of the periods.
 * @returns Local midnight of the last day of its period.
 */
function lastDayOfPeriod(day: Date, granularity: ReportGranularity): Date {
  const lastDay = new Date(day)
  if (granularity === ReportGranularity.WEEK) {
    const daysSinceMonday = (day.getDay() + 6) % 7
    lastDay.setDate(day.getDate() + 6 - daysSinceMonday)
  } else if (granularity === ReportGranularity.MONTH) {
    lastDay.setMonth(day.getMonth() + 1, 0)
  }
  return lastDay
}

/**
 * Splits a range of calendar days into report periods. The first and the last period are cut
 * to the range. Days are counted with calendar arithmetic in the server time zone, so a period
 * that contains a daylight saving change is still a whole number of days.
 *
 * @param fromDate - First day of the range, `YYYY-MM-DD`.
 * @param toDate - Last day of the range, `YYYY-MM-DD`, not before `fromDate`.
 * @param granularity - Length of the periods.
 * @returns The periods in time order.
 * @throws BadRequestException if the range has more than `MAX_REPORT_PERIODS` periods.
 */
export function splitReportPeriods(
  fromDate: string,
  toDate: string,
  granularity: ReportGranularity,
): ReportPeriod[] {
  const periods: ReportPeriod[] = []
  const rangeEnd = startOfLocalDay(toDate)
  let periodStart = startOfLocalDay(fromDate)
  while (periodStart <= rangeEnd) {
    if (periods.length === MAX_REPORT_PERIODS) {
      throw new BadRequestException(
        `The report would have more than ${MAX_REPORT_PERIODS.toString()} periods: shorten the range or choose a longer granularity`,
      )
    }
    const periodEnd = lastDayOfPeriod(periodStart, granularity)
    const lastDay = periodEnd < rangeEnd ? periodEnd : rangeEnd
    const end = formatCalendarDate(lastDay)
    const endsBefore = startOfNextDay(end)
    periods.push({ start: formatCalendarDate(periodStart), end, startsAt: periodStart, endsBefore })
    periodStart = new Date(endsBefore)
  }
  return periods
}
