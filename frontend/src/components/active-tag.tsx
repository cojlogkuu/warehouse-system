import { Tag } from '@/components/tag'

/** Props of the activity tag. */
interface ActiveTagProps {
  /** Whether the record is active. */
  isActive: boolean
}

/**
 * Says whether a record is in use or deactivated.
 *
 * @param props - The state of the record.
 * @returns The tag.
 */
export function ActiveTag({ isActive }: ActiveTagProps) {
  return <Tag tone={isActive ? 'positive' : 'critical'}>{isActive ? 'Active' : 'Inactive'}</Tag>
}
