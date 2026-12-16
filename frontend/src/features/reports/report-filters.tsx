import { useQuery } from '@tanstack/react-query'
import { SearchField } from '@/components/search-field'
import { SelectField } from '@/components/select-field'
import { categoryListQuery } from '@/features/categories/categories.api'

/** Props of the filters every report has. */
interface ReportFiltersProps {
  /** Typed search term. */
  searchText: string
  /** Chosen category; empty for any. */
  categoryId: string
  /** Receives changed filters. */
  onFilterChange: (changes: { search?: string; categoryId?: string }) => void
}

/**
 * The product filters shared by the reports: search by name or SKU and category. They are meant
 * to sit in a `FilterBar` next to the report's own fields.
 *
 * @param props - Current filters and the change handler.
 * @returns The two fields.
 */
export function ReportFilters({ searchText, categoryId, onFilterChange }: ReportFiltersProps) {
  const categoryList = useQuery(categoryListQuery())
  return (
    <>
      <SearchField
        placeholder="Name or SKU"
        searchText={searchText}
        onSearch={(search) => {
          onFilterChange({ search })
        }}
      />
      <SelectField
        label="Category"
        fieldClassName="w-44"
        value={categoryId}
        onChange={(event) => {
          onFilterChange({ categoryId: event.target.value })
        }}
      >
        <option value="">Any category</option>
        {categoryList.data?.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </SelectField>
    </>
  )
}
