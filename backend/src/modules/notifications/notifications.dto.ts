import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsOptional } from 'class-validator'
import { toQuantity } from '../../common/validators'
import type { Prisma } from '../../generated/prisma/client'
import { NotificationStatus, NotificationType } from '../../generated/prisma/enums'
import { ProductSummaryDto } from '../products/products.dto'
import { UserSummaryDto } from '../users/users.dto'

/** A stored notification together with its product and the user who acknowledged it. */
export type NotificationWithRelations = Prisma.NotificationGetPayload<{
  include: {
    product: { select: { id: true; sku: true; name: true } }
    acknowledgedBy: { select: { id: true; fullName: true } }
  }
}>

/**
 * Query parameters of the notification list.
 */
export class NotificationQueryDto {
  /** Only notifications with this status. */
  @ApiPropertyOptional({ enum: NotificationStatus, enumName: 'NotificationStatus' })
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus
}

/**
 * A number of records.
 */
export class CountDto {
  /** The number. */
  @ApiProperty({ type: 'integer' })
  count: number

  /**
   * Wraps a number.
   *
   * @param count - The number.
   * @returns The response.
   */
  static of(count: number): CountDto {
    return Object.assign(new CountDto(), { count })
  }
}

/**
 * An in-app low-stock alert.
 */
export class NotificationDto {
  /** Identifier. */
  @ApiProperty({ format: 'uuid' })
  id: string

  /** Kind of the notification. */
  @ApiProperty({ enum: NotificationType, enumName: 'NotificationType' })
  type: NotificationType

  /** ACTIVE, then ACKNOWLEDGED (optional), then RESOLVED. */
  @ApiProperty({ enum: NotificationStatus, enumName: 'NotificationStatus' })
  status: NotificationStatus

  /** Product whose stock is low. */
  @ApiProperty({ type: ProductSummaryDto })
  product: ProductSummaryDto

  /** Text shown to the user. */
  @ApiProperty()
  message: string

  /** Quantity when the alert was raised. */
  @ApiProperty({ example: '3.000' })
  quantityAtAlert: string

  /** Threshold when the alert was raised. */
  @ApiProperty({ example: '5.000' })
  minStockLevel: string

  /** User who acknowledged the alert. */
  @ApiProperty({ type: UserSummaryDto, nullable: true })
  acknowledgedBy: UserSummaryDto | null

  /** Time of the acknowledgement. */
  @ApiProperty({ type: Date, nullable: true })
  acknowledgedAt: Date | null

  /** Time the stock stopped being low. */
  @ApiProperty({ type: Date, nullable: true })
  resolvedAt: Date | null

  /** Time the alert was raised. */
  @ApiProperty()
  createdAt: Date

  /**
   * Maps a stored notification to its public data.
   *
   * @param notification - Stored notification with its product and acknowledging user.
   * @returns The public data of that notification.
   */
  static fromRecord(notification: NotificationWithRelations): NotificationDto {
    const { acknowledgedBy } = notification
    return Object.assign(new NotificationDto(), {
      id: notification.id,
      type: notification.type,
      status: notification.status,
      product: ProductSummaryDto.fromRecord(notification.product),
      message: notification.message,
      quantityAtAlert: toQuantity(notification.quantityAtAlert),
      minStockLevel: toQuantity(notification.minStockLevel),
      acknowledgedBy: acknowledgedBy ? UserSummaryDto.fromRecord(acknowledgedBy) : null,
      acknowledgedAt: notification.acknowledgedAt,
      resolvedAt: notification.resolvedAt,
      createdAt: notification.createdAt,
    })
  }
}
