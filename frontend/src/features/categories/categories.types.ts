/** A product category. */
export interface Category {
  id: string
  name: string
  description: string | null
}

/** Body of the requests that create or change a category. */
export interface CategoryPayload {
  name: string
  description: string | null
}
