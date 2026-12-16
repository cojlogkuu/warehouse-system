import type { ROLES } from '@/common/constants'

/** Role of a user; decides what the user may do. */
export type Role = (typeof ROLES)[number]

/** Direction of a sorted list. */
export type SortOrder = 'asc' | 'desc'

/** One page of a paginated list, as the API returns it. */
export interface Page<Row> {
  /** Records of the page. */
  items: Row[]
  /** Number of records that match the filters, on all pages. */
  total: number
  /** Number of this page, starting with 1. */
  page: number
  /** Requested number of records per page. */
  pageSize: number
}

/** Answer of the login and refresh routes. */
export interface AccessTokenResponse {
  /** Token sent in the `Authorization` header. */
  accessToken: string
  /** Lifetime of the token in seconds. */
  expiresIn: number
}
