import { Injectable } from '@nestjs/common'
import { Prisma } from '../../../generated/prisma/client'
import { ValuationMethod } from '../../../generated/prisma/enums'
import type { LedgerEntry } from '../../stock/stock.types'
import {
  averageValuation,
  classifyEntry,
  type ProductValuation,
  sumDeltas,
  type ValuationStrategy,
} from './valuation-strategy'

/**
 * The units of one receipt that are still on hand, at the cost of that receipt.
 */
export interface CostLayer {
  /** Receipt movement that created the layer. */
  receiptMovementId: string
  /** Purchase cost per unit. */
  unitCost: Prisma.Decimal
  /** Units of the receipt still on hand. */
  remaining: Prisma.Decimal
  /** Time of the receipt. */
  receivedAt: Date
}

/**
 * Units an outgoing movement took from one layer.
 */
export interface LayerConsumption {
  /** Receipt movement of the layer. */
  receiptMovementId: string
  /** Units taken. */
  quantity: Prisma.Decimal
  /** Cost per unit of the layer. */
  unitCost: Prisma.Decimal
}

/**
 * Units an outgoing movement took although no layer had stock left. It can only arise when the
 * ledger order differs from the commit order (the posting time is taken before the product
 * lock) or after a cancelled receipt whose units were already used. The next units that come
 * in cover it, in the order the deficits arose.
 */
interface OpenDeficit {
  /** Outgoing movement that is short of layers. */
  movementId: string
  /** Units not yet covered by a layer. */
  quantity: Prisma.Decimal
}

/** Outgoing movement identifier -> the pieces it took, in ledger order of the movements. */
type ConsumptionsByMovement = Map<string, LayerConsumption[]>

/**
 * Takes units from the oldest layers that have stock left.
 *
 * @param layers - Layers in receipt order; their remaining quantities are reduced.
 * @param quantity - Units wanted.
 * @returns The pieces taken; together less than wanted if the layers run out.
 */
function drawFromLayers(layers: CostLayer[], quantity: Prisma.Decimal): LayerConsumption[] {
  const pieces: LayerConsumption[] = []
  let missing = quantity
  for (const layer of layers) {
    if (missing.lte(0)) {
      break
    }
    const taken = Prisma.Decimal.min(layer.remaining, missing)
    if (taken.gt(0)) {
      layer.remaining = layer.remaining.minus(taken)
      missing = missing.minus(taken)
      pieces.push({
        receiptMovementId: layer.receiptMovementId,
        quantity: taken,
        unitCost: layer.unitCost,
      })
    }
  }
  return pieces
}

/**
 * Adds up the units of consumption pieces.
 *
 * @param pieces - The pieces.
 * @returns Their total quantity.
 */
function sumPieces(pieces: LayerConsumption[]): Prisma.Decimal {
  return pieces.reduce((total, piece) => total.plus(piece.quantity), new Prisma.Decimal(0))
}

/**
 * Records units of an outgoing movement that no layer could cover.
 *
 * @param deficits - Open deficits in the order they arose.
 * @param movementId - The outgoing movement.
 * @param quantity - Uncovered units; nothing is recorded for zero.
 */
function addDeficit(deficits: OpenDeficit[], movementId: string, quantity: Prisma.Decimal): void {
  if (quantity.gt(0)) {
    deficits.push({ movementId, quantity })
  }
}

/**
 * Drops the open deficit of an outgoing movement that is cancelled.
 *
 * @param deficits - Open deficits; changed in place.
 * @param movementId - The cancelled outgoing movement.
 */
function removeDeficits(deficits: OpenDeficit[], movementId: string): void {
  const stillOpen = deficits.filter((deficit) => deficit.movementId !== movementId)
  deficits.splice(0, deficits.length, ...stillOpen)
}

/**
 * Covers open deficits from the layers, oldest deficit first and from the oldest layers; the
 * covering pieces are added to the consumptions of the movements that were short.
 *
 * @param layers - Layers in receipt order.
 * @param deficits - Open deficits; covered ones are removed.
 * @param consumptions - Consumptions of the outgoing movements.
 */
function settleDeficits(
  layers: CostLayer[],
  deficits: OpenDeficit[],
  consumptions: ConsumptionsByMovement,
): void {
  for (const deficit of deficits) {
    const covering = drawFromLayers(layers, deficit.quantity)
    deficit.quantity = deficit.quantity.minus(sumPieces(covering))
    consumptions.set(deficit.movementId, [
      ...(consumptions.get(deficit.movementId) ?? []),
      ...covering,
    ])
  }
  const stillOpen = deficits.filter((deficit) => deficit.quantity.gt(0))
  deficits.splice(0, deficits.length, ...stillOpen)
}

/** Result of re-pointing the consumptions of a cancelled receipt. */
interface RepointedConsumptions {
  /** All consumptions, none of them referring to the cancelled receipt any more. */
  consumptions: ConsumptionsByMovement
  /** Units the replacement pieces could not cover, per consumer. */
  uncovered: OpenDeficit[]
}

/**
 * Re-points the consumptions of a cancelled receipt (pure: the inputs are not changed). Every
 * piece that an outgoing movement took from that receipt's layer is replaced by replacement
 * pieces: consumers in ledger order, replacements in the order given. Units the replacements
 * cannot cover are returned as deficits of their consumer. In the result no consumption refers
 * to the cancelled receipt, so a later cancellation of such an outgoing movement restores units
 * at the replacement costs and never brings back the cost of the cancelled receipt.
 *
 * @param consumptions - Consumptions of the outgoing movements, in ledger order.
 * @param receiptMovementId - The cancelled receipt.
 * @param replacements - Pieces taken from the other layers for the units already used.
 * @returns The new consumptions and the uncovered units.
 */
function reattributeConsumptions(
  consumptions: ConsumptionsByMovement,
  receiptMovementId: string,
  replacements: LayerConsumption[],
): RepointedConsumptions {
  const queue = replacements.map((piece) => ({ ...piece }))
  const repointedConsumptions: ConsumptionsByMovement = new Map()
  const uncovered: OpenDeficit[] = []
  for (const [movementId, pieces] of consumptions) {
    const repointed: LayerConsumption[] = []
    for (const piece of pieces) {
      if (piece.receiptMovementId !== receiptMovementId) {
        repointed.push(piece)
        continue
      }
      let needed = piece.quantity
      while (needed.gt(0) && queue.length > 0) {
        const replacement = queue[0]
        const taken = Prisma.Decimal.min(needed, replacement.quantity)
        repointed.push({
          receiptMovementId: replacement.receiptMovementId,
          quantity: taken,
          unitCost: replacement.unitCost,
        })
        replacement.quantity = replacement.quantity.minus(taken)
        needed = needed.minus(taken)
        if (replacement.quantity.lte(0)) {
          queue.shift()
        }
      }
      if (needed.gt(0)) {
        uncovered.push({ movementId, quantity: needed })
      }
    }
    repointedConsumptions.set(movementId, repointed)
  }
  return { consumptions: repointedConsumptions, uncovered }
}

/**
 * Finds the layer of a receipt.
 *
 * @param layers - All layers.
 * @param receiptMovementId - The receipt movement.
 * @returns The layer.
 * @throws Error if the receipt has no layer, which a consistent ledger never causes.
 */
function findLayer(layers: CostLayer[], receiptMovementId: string): CostLayer {
  const layer = layers.find((candidate) => candidate.receiptMovementId === receiptMovementId)
  if (!layer) {
    throw new Error(`The ledger has no receipt ${receiptMovementId} before its reversal`)
  }
  return layer
}

/**
 * Concrete strategy of the Strategy pattern: first in, first out. Every receipt is a cost layer;
 * outgoing units leave from the oldest layers. The ledger is replayed in its order:
 *
 * - a receipt adds a layer, then covers open deficits;
 * - a shipment or write-off consumes the oldest layers; units no layer has become a deficit;
 * - its reversal restores exactly the recorded pieces into their original layers (no new
 *   layer), drops its open deficit and covers other deficits;
 * - a receipt reversal removes what is left of its own layer; the units already used are taken
 *   from the oldest other layers and the consumers are re-pointed to them.
 *
 * Value = sum of remaining units x layer cost.
 */
@Injectable()
export class FifoValuationStrategy implements ValuationStrategy {
  /** The valuation method this strategy implements. */
  readonly method = ValuationMethod.FIFO

  /**
   * Values the stock of one product by replaying its ledger through cost layers.
   *
   * @param entries - The ledger entries of the product up to the report date, in ledger order.
   * @returns Quantity, average unit cost of the layers on hand and value.
   */
  valuate(entries: LedgerEntry[]): ProductValuation {
    const layers: CostLayer[] = []
    let consumptions: ConsumptionsByMovement = new Map()
    const deficits: OpenDeficit[] = []
    for (const entry of entries) {
      const quantity = entry.quantityDelta.abs()
      const originalId = entry.reversalOfId ?? ''
      switch (classifyEntry(entry)) {
        case 'RECEIPT':
          this.addLayer(layers, entry)
          settleDeficits(layers, deficits, consumptions)
          break
        case 'OUTGOING': {
          const pieces = this.consume(layers, quantity)
          consumptions.set(entry.movementId, pieces)
          addDeficit(deficits, entry.movementId, quantity.minus(sumPieces(pieces)))
          break
        }
        case 'OUTGOING_REVERSAL':
          this.restore(layers, consumptions.get(originalId) ?? [])
          consumptions.delete(originalId)
          removeDeficits(deficits, originalId)
          settleDeficits(layers, deficits, consumptions)
          break
        case 'RECEIPT_REVERSAL': {
          const fromOwnLayer = Prisma.Decimal.min(findLayer(layers, originalId).remaining, quantity)
          this.removeFromLayer(layers, originalId, fromOwnLayer)
          const usedUnits = quantity.minus(fromOwnLayer)
          if (usedUnits.gt(0)) {
            const repointing = reattributeConsumptions(
              consumptions,
              originalId,
              this.consume(layers, usedUnits),
            )
            consumptions = repointing.consumptions
            deficits.push(...repointing.uncovered)
          }
          break
        }
      }
    }
    const totalValue = layers.reduce(
      (total, layer) => total.plus(layer.remaining.times(layer.unitCost)),
      new Prisma.Decimal(0),
    )
    return averageValuation(sumDeltas(entries), totalValue)
  }

  /**
   * Adds the layer of a receipt.
   *
   * @param layers - Layers in receipt order.
   * @param entry - The receipt entry.
   */
  private addLayer(layers: CostLayer[], entry: LedgerEntry): void {
    layers.push({
      receiptMovementId: entry.movementId,
      unitCost: entry.unitCost ?? new Prisma.Decimal(0),
      remaining: entry.quantityDelta,
      receivedAt: entry.occurredAt,
    })
  }

  /**
   * Takes units from the oldest layers that have stock left.
   *
   * @param layers - Layers in receipt order.
   * @param quantity - Units wanted.
   * @returns The pieces taken; together less than wanted if the layers run out.
   */
  private consume(layers: CostLayer[], quantity: Prisma.Decimal): LayerConsumption[] {
    return drawFromLayers(layers, quantity)
  }

  /**
   * Puts the pieces of a cancelled outgoing movement back into their layers.
   *
   * @param layers - All layers.
   * @param consumed - The pieces the movement took.
   */
  private restore(layers: CostLayer[], consumed: LayerConsumption[]): void {
    for (const piece of consumed) {
      const layer = findLayer(layers, piece.receiptMovementId)
      layer.remaining = layer.remaining.plus(piece.quantity)
    }
  }

  /**
   * Removes units from the layer of a receipt.
   *
   * @param layers - All layers.
   * @param receiptMovementId - The receipt.
   * @param quantity - Units to remove, at most what is left in the layer.
   */
  private removeFromLayer(
    layers: CostLayer[],
    receiptMovementId: string,
    quantity: Prisma.Decimal,
  ): void {
    const layer = findLayer(layers, receiptMovementId)
    layer.remaining = layer.remaining.minus(quantity)
  }
}
