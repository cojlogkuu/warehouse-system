import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { toQuantity } from '../../common/validators'
import type { Notification } from '../../generated/prisma/client'
import { NotificationStatus, NotificationType } from '../../generated/prisma/enums'
import { PrismaService } from '../../prisma/prisma.service'
import { violatesUniqueConstraint } from '../../prisma/prisma.utils'
import type { StockChangedEvent } from '../stock/events/stock-observer'
import { isLowStock } from '../stock/stock-level.service'
import { CountDto, NotificationDto, type NotificationQueryDto } from './notifications.dto'
import { type LockedProductStock, NotificationsRepository } from './notifications.repository'

/**
 * Application logic of the in-app low-stock alerts. A product has at most one open alert
 * (ACTIVE or ACKNOWLEDGED); it is resolved automatically when the stock is no longer low.
 *
 * The observers call this service after the stock change has been committed, so two changes of
 * one product may be reported out of order. Every decision therefore locks the product row and
 * looks at its current stock: the event only says that something changed.
 */
@Injectable()
export class NotificationsService {
  /**
   * Creates the service.
   *
   * @param prisma - Database client, used to open transactions.
   * @param notifications - Data access for notifications.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsRepository,
  ) {}

  /**
   * Lists notifications, newest first.
   *
   * @param notificationQuery - Conditions of the list.
   * @returns The notifications.
   */
  async listNotifications(notificationQuery: NotificationQueryDto): Promise<NotificationDto[]> {
    const notifications = await this.notifications.findAll(notificationQuery.status)
    return notifications.map((notification) => NotificationDto.fromRecord(notification))
  }

  /**
   * Counts the alerts nobody has acknowledged yet (the badge of the bell).
   *
   * @returns The number of ACTIVE notifications.
   */
  async countActive(): Promise<CountDto> {
    return CountDto.of(await this.notifications.count(NotificationStatus.ACTIVE))
  }

  /**
   * Acknowledges an alert. Acknowledging it again changes nothing and keeps the first user.
   *
   * @param id - Identifier of the notification.
   * @param userId - User who acknowledges it.
   * @returns The notification.
   * @throws NotFoundException if there is no such notification.
   * @throws ConflictException if it is already resolved.
   */
  async acknowledge(id: string, userId: string): Promise<NotificationDto> {
    const changedCount = await this.notifications.acknowledge(id, userId, new Date())
    const notification = await this.notifications.findById(id)
    if (!notification) {
      throw new NotFoundException('Notification not found')
    }
    if (changedCount === 0 && notification.status === NotificationStatus.RESOLVED) {
      throw new ConflictException('The notification is already resolved')
    }
    return NotificationDto.fromRecord(notification)
  }

  /**
   * Raises the low-stock alert of a product if its stock is low now and no alert is open.
   *
   * @param event - The stock change that may have made the stock low.
   * @returns The new alert, or `null` if none was needed.
   */
  async raiseLowStock(event: StockChangedEvent): Promise<Notification | null> {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const product = await this.notifications.lockProduct(event.productId, transaction)
        if (!product || !isLowStock(product.quantity, product.minStockLevel)) {
          return null
        }
        if (await this.notifications.findOpen(product.id, transaction)) {
          return null
        }
        return this.notifications.create(
          {
            type: NotificationType.LOW_STOCK,
            productId: product.id,
            message: this.lowStockMessage(product),
            quantityAtAlert: product.quantity,
            minStockLevel: product.minStockLevel,
          },
          transaction,
        )
      })
    } catch (error) {
      // The partial unique index allows one open alert per product: it is already there
      if (violatesUniqueConstraint(error)) {
        return null
      }
      throw error
    }
  }

  /**
   * Resolves the open alert of a product if its stock is no longer low now.
   *
   * @param productId - Identifier of the product.
   * @param resolvedAt - Time of the stock change that ended the shortage.
   * @returns The number of resolved alerts, 0 or 1.
   */
  resolveForProduct(productId: string, resolvedAt: Date): Promise<number> {
    return this.prisma.$transaction(async (transaction) => {
      const product = await this.notifications.lockProduct(productId, transaction)
      if (product && isLowStock(product.quantity, product.minStockLevel)) {
        return 0
      }
      return this.notifications.resolveOpen(productId, resolvedAt, transaction)
    })
  }

  /**
   * Builds the text of a low-stock alert.
   *
   * @param product - Stock of the product.
   * @returns The text.
   */
  private lowStockMessage(product: LockedProductStock): string {
    return (
      `Low stock: ${product.sku} "${product.name}" has ${toQuantity(product.quantity)}, ` +
      `minimum ${toQuantity(product.minStockLevel)}`
    )
  }
}
