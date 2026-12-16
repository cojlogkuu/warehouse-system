import { useQuery } from '@tanstack/react-query'
import { useId, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { SEARCH_DELAY_MS } from '@/common/constants'
import { formatQuantity, joinClassNames } from '@/common/format'
import { useDebouncedValue } from '@/common/use-debounced-value'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import { Icon } from '@/components/icon'
import { productListQuery } from '@/features/products/products.api'
import type { Product } from '@/features/products/products.types'

/** Number of suggestions shown at once. */
const SUGGESTION_COUNT = 10

/** Narrowest width of the suggestion list, so that names stay readable in narrow columns. */
const MIN_LIST_WIDTH = 360

/** Tallest suggestion list, in pixels. */
const MAX_LIST_HEIGHT = 320

/** Space kept between the list and the edges of the window. */
const EDGE_GAP = 8

/** Where the suggestion list is drawn, in viewport pixels: below the input or above it. */
interface ListPosition {
  top?: number
  bottom?: number
  left: number
  width: number
  maxHeight: number
}

/** Props of the product picker. */
interface ProductPickerProps {
  /** Name of the field. */
  label: string
  /** Whether the label is read only by screen readers, as in a table row. */
  isLabelHidden?: boolean
  /** Text of the chosen product, such as `SKU · Name`; empty if none is chosen. */
  selectedText: string
  /** Receives the chosen product. */
  onSelect: (product: Product) => void
  /** Clears the choice; without it the choice cannot be cleared. */
  onClear?: () => void
  /** Why the choice is rejected. */
  error?: string | undefined
  /** Whether a product must be chosen. */
  isRequired?: boolean
  /** Whether deactivated products are offered too. */
  includeInactive?: boolean
  /** Text shown while nothing is chosen. */
  placeholder?: string
  /** Classes of the wrapper, such as a width. */
  fieldClassName?: string
  /** Reference to the input, so that a form can focus it. */
  ref?: Ref<HTMLInputElement>
}

/**
 * Chooses a product by typing a part of its name or SKU. The suggestions come from the catalog,
 * ten at a time. It follows the combobox pattern: arrows move through the suggestions, Enter
 * chooses, Escape closes. The list is drawn above everything, so a scrolling table cannot cut it
 * off.
 *
 * @param props - Label, current choice, handlers and options.
 * @returns The field.
 */
export function ProductPicker({
  label,
  isLabelHidden,
  selectedText,
  onSelect,
  onClear,
  error,
  isRequired,
  includeInactive,
  placeholder = 'Search by name or SKU',
  fieldClassName,
  ref,
}: ProductPickerProps) {
  const fieldId = useId()
  const listId = `${fieldId}-list`
  const messageId = `${fieldId}-message`
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [searchText, setSearchText] = useState('')
  const [isEditing, setEditing] = useState(false)
  const [isOpen, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [listPosition, setListPosition] = useState<ListPosition | null>(null)
  const searchTerm = useDebouncedValue(searchText, SEARCH_DELAY_MS).trim()
  const suggestionPage = useQuery({
    ...productListQuery({
      search: searchTerm || undefined,
      isActive: includeInactive ? undefined : true,
      page: 1,
      pageSize: SUGGESTION_COUNT,
      sortBy: 'name',
      sortOrder: 'asc',
    }),
    enabled: isOpen,
  })
  const suggestions = suggestionPage.data?.items ?? []
  const shownIndex = Math.min(activeIndex, Math.max(suggestions.length - 1, 0))

  useLayoutEffect(() => {
    if (!isOpen) {
      return
    }
    /** Places the list below the input. */
    function placeList(): void {
      const inputBox = inputRef.current?.getBoundingClientRect()
      if (!inputBox) {
        return
      }
      const spaceBelow = window.innerHeight - inputBox.bottom - EDGE_GAP
      const spaceAbove = inputBox.top - EDGE_GAP
      // A line low on the screen opens its list upwards, so that it stays in the window
      const opensAbove = spaceBelow < MAX_LIST_HEIGHT && spaceAbove > spaceBelow
      const width = Math.max(inputBox.width, MIN_LIST_WIDTH)
      const left = Math.max(EDGE_GAP, Math.min(inputBox.left, window.innerWidth - width - EDGE_GAP))
      setListPosition(
        opensAbove
          ? {
              bottom: window.innerHeight - inputBox.top + 2,
              left,
              width,
              maxHeight: Math.min(MAX_LIST_HEIGHT, spaceAbove),
            }
          : {
              top: inputBox.bottom + 2,
              left,
              width,
              maxHeight: Math.min(MAX_LIST_HEIGHT, spaceBelow),
            },
      )
    }
    placeList()
    window.addEventListener('scroll', placeList, true)
    window.addEventListener('resize', placeList)
    return () => {
      window.removeEventListener('scroll', placeList, true)
      window.removeEventListener('resize', placeList)
    }
  }, [isOpen])

  /** Closes the suggestions and shows the chosen product again. */
  function closeList(): void {
    setOpen(false)
    setEditing(false)
    setSearchText('')
  }

  /**
   * Takes a suggestion.
   *
   * @param product - The chosen product.
   */
  function chooseProduct(product: Product): void {
    onSelect(product)
    closeList()
  }

  /**
   * Passes the input element to the internal and the outer reference.
   *
   * @param inputElement - The input, or `null` when it is removed.
   */
  function attachInput(inputElement: HTMLInputElement | null): void {
    inputRef.current = inputElement
    if (typeof ref === 'function') {
      ref(inputElement)
    } else if (ref) {
      ref.current = inputElement
    }
  }

  const activeOptionId =
    isOpen && suggestions.length > 0 ? `${fieldId}-option-${shownIndex.toString()}` : undefined

  return (
    <div className={joinClassNames('relative flex min-w-0 flex-col gap-1', fieldClassName)}>
      <label
        htmlFor={fieldId}
        className={isLabelHidden ? 'sr-only' : 'text-[0.8125rem] font-medium'}
      >
        {label}
        {isRequired && !isLabelHidden && (
          <span aria-hidden="true" className="text-critical">
            {' '}
            *
          </span>
        )}
      </label>
      <div className="relative">
        <input
          ref={attachInput}
          id={fieldId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={activeOptionId}
          aria-invalid={Boolean(error)}
          aria-required={isRequired}
          aria-describedby={error ? messageId : undefined}
          placeholder={placeholder}
          value={isEditing ? searchText : selectedText}
          onFocus={(event) => {
            event.target.select()
          }}
          onChange={(event) => {
            setSearchText(event.target.value)
            setEditing(true)
            setOpen(true)
            setActiveIndex(0)
          }}
          onBlur={closeList}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              if (!isOpen) {
                setOpen(true)
                setActiveIndex(0)
                return
              }
              const step = event.key === 'ArrowDown' ? 1 : -1
              setActiveIndex(
                Math.min(Math.max(shownIndex + step, 0), Math.max(suggestions.length - 1, 0)),
              )
            } else if (event.key === 'Enter' && isOpen) {
              event.preventDefault()
              const activeProduct = suggestions.at(shownIndex)
              if (activeProduct) {
                chooseProduct(activeProduct)
              }
            } else if (event.key === 'Escape' && isOpen) {
              // Only the list closes, not a dialog around the field
              event.preventDefault()
              event.stopPropagation()
              closeList()
            }
          }}
          className={joinClassNames(
            CONTROL_CLASS_NAME,
            'h-9 w-full text-ellipsis',
            onClear && selectedText && 'pr-8',
          )}
        />
        {onClear && selectedText && !isEditing && (
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            onClick={onClear}
            className="text-ink-muted hover:text-ink absolute top-2.5 right-2 rounded-sm"
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      {error && (
        <p id={messageId} className="text-critical text-xs">
          {error}
        </p>
      )}
      {isOpen && listPosition && (
        <div
          className="bg-surface border-line-strong shadow-overlay fixed z-50 overflow-auto rounded-md border"
          style={listPosition}
        >
          <ul id={listId} role="listbox" aria-label={`${label}: suggestions`}>
            {suggestions.map((product, index) => (
              <li
                key={product.id}
                id={`${fieldId}-option-${index.toString()}`}
                role="option"
                aria-selected={index === shownIndex}
                onMouseDown={(event) => {
                  // Keeps the focus in the input, so that the click is not lost to its blur
                  event.preventDefault()
                }}
                onMouseEnter={() => {
                  setActiveIndex(index)
                }}
                onClick={() => {
                  chooseProduct(product)
                }}
                className={joinClassNames(
                  'flex cursor-pointer items-baseline gap-3 border-b px-3 py-2 last:border-b-0',
                  index === shownIndex && 'bg-accent-soft',
                )}
              >
                <span className="font-mono text-xs whitespace-nowrap">{product.sku}</span>
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {product.name}
                  {!product.isActive && <span className="text-ink-muted"> (inactive)</span>}
                </span>
                <span className="figure text-ink-muted text-xs whitespace-nowrap">
                  {formatQuantity(product.quantity)} {product.unit.code}
                </span>
              </li>
            ))}
          </ul>
          {suggestions.length === 0 && (
            <p role="status" className="text-ink-muted px-3 py-2">
              {suggestionPage.error
                ? suggestionPage.error.message
                : suggestionPage.isFetching
                  ? 'Searching…'
                  : 'No product matches.'}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
