import { Injectable } from '@nestjs/common'
import type { Notification, Prisma } from '../../generated/prisma/client'
import { NotificationStatus } from '../../generated/prisma/enums'
import { PrismaService } from '../../prisma/prisma.service'
import type { NotificationWithRelations } from './notifications.dto'

/** Records loaded together with a notification. */
const RELATIONS = {
  product: { select: { id: true, sku: true, name: true } },
  acknowledgedBy: { select: { id: true, fullName: true } },
} as const

/** Statuses of an alert that is still open. */
const OPEN_STATUSES = [NotificationStatus.ACTIVE, NotificationStatus.ACKNOWLEDGED]

/** Current stock of a product, read under its row lock. */
export type LockedProductStock = Prisma.ProductGetPayload<{
  select: { id: true; sku: true; name: true; quantity: true; minStockLevel: true }
}>

/**
 * Data access for the `Notification` entity.
 */
@Injectable()
export class NotificationsRepository {
  /**
   * Creates the repository.
   *
   * @param prisma - Database client.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lists notifications, newest first.
   *
   * @param status - Only notifications with this status, if given.
   * @returns The notifications.
   */
  findAll(status: NotificationStatus | undefined): Promise<NotificationWithRelations[]> {
    return this.prisma.notification.findMany({
      where: { status },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: RELATIONS,
    })
  }

  /**
   * Finds a notification by identifier.
   *
   * @param id - Identifier of the notification.
   * @returns The notification, or `null` if there is none.
   */
  findById(id: string): Promise<NotificationWithRelations | null> {
    return this.prisma.notification.findUnique({ where: { id }, include: RELATIONS })
  }

  /**
   * Counts the notifications with a status.
   *
   * @param status - The status.
   * @returns The number of notifications.
   */
  count(status: NotificationStatus): Promise<number> {
    return this.prisma.notification.count({ where: { status } })
  }

  /**
   * Acknowledges a notification if it is still ACTIVE.
   *
   * @param id - Identifier of the notification.
   * @param acknowledgedById - User who acknowledges it.
   * @param acknowledgedAt - Time of the acknowledgement.
   * @returns The number of changed notifications, 0 or 1.
   */
  async acknowledge(id: string, acknowledgedById: string, acknowledgedAt: Date): Promise<number> {
    const { count } = await this.prisma.notification.updateMany({
      where: { id, status: NotificationStatus.ACTIVE },
      data: { status: NotificationStatus.ACKNOWLEDGED, acknowledgedById, acknowledgedAt },
    })
    return count
  }

  /**
   * Locks the row of a product until the end of the transaction and reads its stock. The lock
   * orders the alert decisions of one product after each other and after its postings.
   *
   * @param productId - Identifier of the product.
   * @param transaction - Transaction of the alert decision.
   * @returns The stock of the product, or `null` if there is no such product.
   */
  async lockProduct(
    productId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<LockedProductStock | null> {
    await transaction.$queryRaw`SELECT id FROM products WHERE id = ${productId}::uuid FOR UPDATE`
    return transaction.product.findUnique({
      where: { id: productId },
      select: { id: true, sku: true, name: true, quantity: true, minStockLevel: true },
    })
  }

  /**
   * Finds the open alert of a product.
   *
   * @param productId - Identifier of the product.
   * @param transaction - Transaction of the alert decision.
   * @returns The ACTIVE or ACKNOWLEDGED alert, or `null` if there is none.
   */
  findOpen(productId: string, transaction: Prisma.TransactionClient): Promise<Notification | null> {
    return transaction.notification.findFirst({
      where: { productId, status: { in: OPEN_STATUSES } },
    })
  }

  /**
   * Inserts an ACTIVE notification.
   *
   * @param data - Values of the new notification.
   * @param transaction - Transaction of the alert decision.
   * @returns The created notification.
   */
  create(
    data: Prisma.NotificationUncheckedCreateInput,
    transaction: Prisma.TransactionClient,
  ): Promise<Notification> {
    return transaction.notification.create({ data })
  }

  /**
   * Resolves the open alert of a product.
   *
   * @param productId - Identifier of the product.
   * @param resolvedAt - Time the stock stopped being low.
   * @param transaction - Transaction of the alert decision.
   * @returns The number of resolved notifications, 0 or 1.
   */
  async resolveOpen(
    productId: string,
    resolvedAt: Date,
    transaction: Prisma.TransactionClient,
  ): Promise<number> {
    const { count } = await transaction.notification.updateMany({
      where: { productId, status: { in: OPEN_STATUSES } },
      data: { status: NotificationStatus.RESOLVED, resolvedAt },
    })
    return count
  }
}
