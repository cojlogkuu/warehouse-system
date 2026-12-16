/** Way the stock is valued in the financial report. */
export type ValuationMethod = 'FIFO' | 'WEIGHTED_AVERAGE' | 'LAST_PURCHASE_PRICE'

/** Body of the request that changes the settings. */
export interface SettingsPayload {
  companyName: string
  companyAddress: string
  defaultValuationMethod: ValuationMethod
  lowStockAlertsEnabled: boolean
}

/** The settings of the system. */
export interface Settings extends SettingsPayload {
  updatedAt: string
}
