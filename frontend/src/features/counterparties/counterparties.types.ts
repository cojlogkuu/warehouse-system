import type { COUNTERPARTY_TYPES } from '@/common/constants'

/** Whether a counterparty supplies goods, buys them or both. */
export type CounterpartyType = (typeof COUNTERPARTY_TYPES)[number]

/** The part of a counterparty that other records carry with them. */
export interface CounterpartySummary {
  id: string
  name: string
  type: CounterpartyType
  isActive: boolean
}

/** A supplier or customer. */
export interface Counterparty extends CounterpartySummary {
  taxId: string | null
  email: string | null
  phone: string | null
  address: string | null
  createdAt: string
  updatedAt: string
}

/** Body of the requests that create or change a counterparty. */
export interface CounterpartyPayload {
  name: string
  type: CounterpartyType
  taxId: string | null
  email: string | null
  phone: string | null
  address: string | null
}

/** Query parameters of the counterparty list. */
export interface CounterpartyFilter {
  type?: CounterpartyType | undefined
  search?: string | undefined
  isActive?: boolean | undefined
}
