import { BadRequestException } from '@nestjs/common'

/** Form of a calendar date in requests and responses. */
export const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * Returns the current calendar date in the time zone of the server.
 *
 * @returns The date as `YYYY-MM-DD`.
 */
export function currentCalendarDate(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear().toString()}-${month}-${day}`
}

/**
 * Converts a calendar date into the value Prisma writes to a `date` column (midnight UTC).
 *
 * @param calendarDate - Date as `YYYY-MM-DD`.
 * @returns The value for the column.
 */
export function toDateColumn(calendarDate: string): Date {
  return new Date(`${calendarDate}T00:00:00.000Z`)
}

/**
 * Formats the value Prisma reads from a `date` column.
 *
 * @param storedDate - Value of the column (midnight UTC).
 * @returns The date as `YYYY-MM-DD`.
 */
export function fromDateColumn(storedDate: Date): string {
  return storedDate.toISOString().slice(0, 10)
}

/**
 * Returns the moment a calendar day begins in the time zone of the server.
 *
 * @param calendarDate - Date as `YYYY-MM-DD`.
 * @returns Midnight of that day.
 */
export function startOfLocalDay(calendarDate: string): Date {
  const [year, month, day] = calendarDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/**
 * Returns the moment the day after a calendar date begins, the exclusive end of that date.
 *
 * @param calendarDate - Date as `YYYY-MM-DD`.
 * @returns Midnight of the next day.
 */
export function startOfNextDay(calendarDate: string): Date {
  const nextDay = startOfLocalDay(calendarDate)
  nextDay.setDate(nextDay.getDate() + 1)
  return nextDay
}

/**
 * Checks that a date range of a list is not reversed.
 *
 * @param fromDate - First day of the range, if any.
 * @param toDate - Last day of the range, if any.
 * @throws BadRequestException if the first day is after the last one.
 */
export function assertDateRange(fromDate: string | undefined, toDate: string | undefined): void {
  // Dates in the form YYYY-MM-DD compare correctly as texts
  if (fromDate && toDate && fromDate > toDate) {
    throw new BadRequestException('from must not be after to')
  }
}
