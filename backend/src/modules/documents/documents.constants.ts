import { CounterpartyType } from '../../generated/prisma/enums'

/** Counterparties a receipt can come from. */
export const SUPPLIER_TYPES: CounterpartyType[] = [CounterpartyType.SUPPLIER, CounterpartyType.BOTH]

/** Counterparties a shipment can go to. */
export const CUSTOMER_TYPES: CounterpartyType[] = [CounterpartyType.CUSTOMER, CounterpartyType.BOTH]

/**
 * Limits of the transactions that lock rows. Concurrent postings of the same products wait for
 * each other, so they get more time than the Prisma defaults (2 s to start, 5 s to finish).
 */
export const LOCKING_TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 20_000 }
