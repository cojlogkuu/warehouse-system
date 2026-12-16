import { Icon } from '@/components/icon'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import { FormField } from '@/components/form-field'
import { joinClassNames } from '@/common/format'

/** Longest search term the API accepts. */
const MAX_SEARCH_LENGTH = 200

/** Props of a search field. */
interface SearchFieldProps {
  /** What the list is searched by. */
  placeholder: string
  /** Current search term. */
  searchText: string
  /** Receives the term on every change. */
  onSearch: (searchText: string) => void
}

/**
 * The search box of a list.
 *
 * @param props - Placeholder, term and change handler.
 * @returns The field.
 */
export function SearchField({ placeholder, searchText, onSearch }: SearchFieldProps) {
  return (
    <FormField label="Search" fieldClassName="w-56">
      {(controlProps) => (
        <div className="relative">
          <span className="text-ink-subtle pointer-events-none absolute top-2.5 left-2.5">
            <Icon name="search" />
          </span>
          <input
            {...controlProps}
            type="search"
            autoComplete="off"
            maxLength={MAX_SEARCH_LENGTH}
            placeholder={placeholder}
            value={searchText}
            onChange={(event) => {
              onSearch(event.target.value)
            }}
            className={joinClassNames(CONTROL_CLASS_NAME, 'h-9 w-full pl-8')}
          />
        </div>
      )}
    </FormField>
  )
}
