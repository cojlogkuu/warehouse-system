import { Injectable } from '@nestjs/common'
import type { ValuationMethod } from '../../../generated/prisma/enums'
import { FifoValuationStrategy } from './fifo-valuation.strategy'
import { LastPurchasePriceValuationStrategy } from './last-purchase-price-valuation.strategy'
import type { ValuationStrategy } from './valuation-strategy'
import { WeightedAverageValuationStrategy } from './weighted-average-valuation.strategy'

/**
 * Finds the strategy of a valuation method, so that the valuation service never switches on the
 * method (Pure Fabrication). A new method is a new strategy registered here.
 */
@Injectable()
export class ValuationStrategyResolver {
  private readonly strategies: Map<ValuationMethod, ValuationStrategy>

  /**
   * Creates the resolver.
   *
   * @param fifoStrategy - First in, first out.
   * @param averageStrategy - Moving weighted average.
   * @param lastPriceStrategy - Last purchase price.
   */
  constructor(
    fifoStrategy: FifoValuationStrategy,
    averageStrategy: WeightedAverageValuationStrategy,
    lastPriceStrategy: LastPurchasePriceValuationStrategy,
  ) {
    this.strategies = new Map(
      [fifoStrategy, averageStrategy, lastPriceStrategy].map((strategy) => [
        strategy.method,
        strategy,
      ]),
    )
  }

  /**
   * Returns the strategy of a valuation method.
   *
   * @param method - The method.
   * @returns Its strategy.
   * @throws Error if no strategy is registered for the method.
   */
  resolve(method: ValuationMethod): ValuationStrategy {
    const strategy = this.strategies.get(method)
    if (!strategy) {
      throw new Error(`No valuation strategy is registered for ${method}`)
    }
    return strategy
  }
}
