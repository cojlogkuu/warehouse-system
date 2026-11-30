import { SelectField } from '@/components/select-field'

/** Props of the status filter. */
interface StatusFilterProps {
  /** `active`, `inactive` or `all`. */
  status: string
  /** Receives the chosen status. */
  onStatusChange: (status: string) => void
}

/**
 * Chooses between active records, deactivated ones and both.
 *
 * @param props - Chosen status and change handler.
 * @returns The select.
 */
export function StatusFilter({ status, onStatusChange }: StatusFilterProps) {
  return (
    <SelectField
      label="Status"
      fieldClassName="w-32"
      value={status}
      onChange={(event) => {
        onStatusChange(event.target.value)
      }}
    >
      <option value="active">Active</option>
      <option value="inactive">Inactive</option>
      <option value="all">All</option>
    </SelectField>
  )
}
