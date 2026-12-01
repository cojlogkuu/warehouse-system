import { NOTIFICATION_STATUS_LABELS } from '@/common/constants'
import { Tag } from '@/components/tag'
import type { NotificationStatus } from '@/features/notifications/notifications.types'

/** Colour of each status: needs attention, seen, over. */
const STATUS_TONES = {
  ACTIVE: 'caution',
  ACKNOWLEDGED: 'accent',
  RESOLVED: 'positive',
} as const satisfies Record<NotificationStatus, string>

/** Props of the status tag. */
interface NotificationStatusTagProps {
  /** Status of the alert. */
  status: NotificationStatus
}

/**
 * The status of a low-stock alert as a coloured tag.
 *
 * @param props - The status.
 * @returns The tag.
 */
export function NotificationStatusTag({ status }: NotificationStatusTagProps) {
  return <Tag tone={STATUS_TONES[status]}>{NOTIFICATION_STATUS_LABELS[status]}</Tag>
}
