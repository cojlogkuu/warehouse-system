/**
 * Length of the periods of the movement dynamics report. A TypeScript enum of this module, not
 * a database enum: no column stores it.
 */
export enum ReportGranularity {
  DAY = 'DAY',
  WEEK = 'WEEK',
  MONTH = 'MONTH',
}

/**
 * One period of the movement dynamics report: whole calendar days in the server time zone.
 */
export interface ReportPeriod {
  /** First day, as `YYYY-MM-DD`. */
  start: string
  /** Last day, as `YYYY-MM-DD`. */
  end: string
  /** Moment the first day begins. */
  startsAt: Date
  /** Moment the day after the last day begins (exclusive end). */
  endsBefore: Date
}
