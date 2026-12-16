/** A unit of measure. */
export interface Unit {
  id: string
  code: string
  name: string
}

/** Body of the requests that create or change a unit. */
export interface UnitPayload {
  code: string
  name: string
}
