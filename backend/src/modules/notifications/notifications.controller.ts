import { Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import type { AuthenticatedUser } from '../../common/types'
import { Role } from '../../generated/prisma/enums'
import { CountDto, NotificationDto, NotificationQueryDto } from './notifications.dto'
import { NotificationsService } from './notifications.service'

/**
 * REST routes of the low-stock notifications: administrators, managers and storekeepers may
 * view and acknowledge them; alerts are raised and resolved automatically.
 */
@ApiTags('notifications')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MANAGER, Role.STOREKEEPER)
@Controller('notifications')
export class NotificationsController {
  /**
   * Creates the controller.
   *
   * @param notifications - Application logic of notifications.
   */
  constructor(private readonly notifications: NotificationsService) {}

  /**
   * Lists notifications, newest first.
   *
   * @param notificationQuery - Conditions of the list.
   * @returns The notifications.
   */
  @Get()
  @ApiOkResponse({ type: [NotificationDto] })
  listNotifications(@Query() notificationQuery: NotificationQueryDto): Promise<NotificationDto[]> {
    return this.notifications.listNotifications(notificationQuery)
  }

  /**
   * Counts the alerts nobody has acknowledged yet.
   *
   * @returns The number of ACTIVE notifications.
   */
  @Get('active-count')
  @ApiOkResponse({ type: CountDto })
  countActive(): Promise<CountDto> {
    return this.notifications.countActive()
  }

  /**
   * Acknowledges an alert.
   *
   * @param id - Identifier of the notification.
   * @param user - The acknowledging user.
   * @returns The notification.
   */
  @Patch(':id/acknowledge')
  @ApiOkResponse({ type: NotificationDto })
  acknowledgeNotification(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationDto> {
    return this.notifications.acknowledge(id, user.id)
  }
}
