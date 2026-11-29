import { Injectable } from '@nestjs/common'
import { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { escapeLikePattern, lowStockFilter } from '../../prisma/prisma.utils'
import type { LevelWithRelations } from './stock.dto'
import type { LevelFilter } from './stock.types'

/** Columns of a product read under its row lock. */
const LOCKED_COLUMNS = {
  id: true,
  sku: true,
  name: true,
  quantity: true,
  minStockLevel: true,
} as const

/** A product row read under its lock. */
export type LockedProductRow = Prisma.ProductGetPayload<{ select: typeof LOCKED_COLUMNS }>

/**
 * Data access for the stock levels: the cached quantity of the `Product` entity.
 */
@Injectable()
export class StockLevelsRepository {
  /**
   * Creates the repository.
   *
   * @param prisma - Database client.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Locks product rows until the end of the transaction, always in the order of their
   * identifiers so that two transactions cannot wait for each other, then reads them.
   *
   * @param productIds - Identifiers of the products, without duplicates.
   * @param transaction - Transaction of the posting or cancellation.
   * @returns The locked products that exist, ordered by identifier.
   */
  async lockForUpdate(
    productIds: string[],
    transaction: Prisma.TransactionClient,
  ): Promise<LockedProductRow[]> {
    const identifiers = Prisma.join(productIds.map((productId) => Prisma.sql`${productId}::uuid`))
    await transaction.$queryRaw`
      SELECT id FROM products WHERE id IN (${identifiers}) ORDER BY id FOR UPDATE`
    return transaction.product.findMany({
      where: { id: { in: productIds } },
      select: LOCKED_COLUMNS,
      orderBy: { id: 'asc' },
    })
  }

  /**
   * Changes the cached quantity of a locked product.
   *
   * @param id - Identifier of the product.
   * @param quantityDelta - Signed change of the quantity.
   * @param transaction - Transaction that holds the lock of the product.
   * @returns A promise that resolves once the quantity is changed.
   */
  async update(
    id: string,
    quantityDelta: Prisma.Decimal,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    await transaction.product.update({
      where: { id },
      data: { quantity: { increment: quantityDelta } },
      select: { id: true },
    })
  }

  /**
   * Reads the stock levels of the active products.
   *
   * @param filter - Conditions the products must meet.
   * @returns The products with category and unit, ordered by name.
   */
  findAll({ search, categoryId, lowStock }: LevelFilter): Promise<LevelWithRelations[]> {
    const where: Prisma.ProductWhereInput = { isActive: true, categoryId }
    if (search) {
      const contains = escapeLikePattern(search)
      where.OR = [
        { name: { contains, mode: 'insensitive' } },
        { sku: { contains, mode: 'insensitive' } },
      ]
    }
    if (lowStock !== undefined) {
      where.AND = lowStockFilter(lowStock, this.prisma.product.fields.minStockLevel)
    }
    return this.prisma.product.findMany({
      where,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      include: { category: true, unit: true },
    })
  }
}
