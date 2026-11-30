import { useSearchParams } from 'react-router'
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '@/common/constants'

/**
 * Keeps the filters, order and position of a list in the address, so that reload and the back
 * button keep them. Parameters with their default are left out of the address; changing anything
 * but the page returns to the first page.
 *
 * @param defaultParams - Every parameter of the list with its default.
 * @returns The current parameters and a function that changes some of them.
 */
export function useListParams<Name extends string>(
  defaultParams: Readonly<Record<Name, string>>,
): [Record<Name, string>, (changes: Partial<Record<Name, string>>) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const paramNames = Object.keys(defaultParams) as Name[]
  const listParams = Object.fromEntries(
    paramNames.map((name) => [name, searchParams.get(name) ?? defaultParams[name]]),
  ) as Record<Name, string>

  /**
   * Writes changed parameters into the address.
   *
   * @param changes - New values by parameter.
   */
  function changeListParams(changes: Partial<Record<Name, string>>): void {
    const nextParams = new URLSearchParams(searchParams)
    if (!('page' in changes)) {
      nextParams.delete('page')
    }
    for (const [name, paramText] of Object.entries(changes) as [Name, string][]) {
      if (paramText === defaultParams[name]) {
        nextParams.delete(name)
      } else {
        nextParams.set(name, paramText)
      }
    }
    // Applied at once, otherwise the cursor of a search field jumps while typing
    setSearchParams(nextParams, { replace: true, flushSync: true })
  }

  return [listParams, changeListParams]
}

/**
 * Accepts a parameter of the address only if it is one of the known options.
 *
 * @param paramText - Parameter as found in the address.
 * @param options - Accepted values.
 * @param fallback - Used for anything else.
 * @returns A known option.
 */
export function pickOption<Option extends string>(
  paramText: string,
  options: readonly Option[],
  fallback: Option,
): Option {
  return options.find((option) => option === paramText) ?? fallback
}

/**
 * Reads the page number of the address.
 *
 * @param paramText - Parameter as found in the address.
 * @returns A page number of at least 1.
 */
export function toPageNumber(paramText: string): number {
  return /^[1-9]\d{0,5}$/.test(paramText) ? Number(paramText) : 1
}

/**
 * Reads the page size of the address.
 *
 * @param paramText - Parameter as found in the address.
 * @returns One of the offered page sizes.
 */
export function toPageSize(paramText: string): number {
  return PAGE_SIZES.find((size) => size.toString() === paramText) ?? DEFAULT_PAGE_SIZE
}

/**
 * Translates the status filter of a list into the query parameter of the API.
 *
 * @param statusText - `active`, `inactive` or `all`; anything else counts as `active`.
 * @returns Whether to list active or inactive records, or `undefined` for both.
 */
export function toActiveFilter(statusText: string): boolean | undefined {
  if (statusText === 'all') {
    return undefined
  }
  return statusText !== 'inactive'
}
