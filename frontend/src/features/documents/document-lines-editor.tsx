import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form'
import { MAX_DOCUMENT_LINES } from '@/common/constants'
import { joinClassNames } from '@/common/format'
import { Button } from '@/components/button'
import { DocumentLineRow } from '@/features/documents/document-line-row'
import { EMPTY_LINE, type DocumentTypeRules } from '@/features/documents/documents.constants'
import type { DocumentFormValues } from '@/features/documents/documents.types'

/** Classes of a header cell of the lines table. */
const HEADER_CLASS_NAME =
  'bg-surface-sunken border-line-strong caption-label border-b px-2 py-2 whitespace-nowrap'

/**
 * Finds, for every line, an earlier line with the same product. Such lines are allowed (a receipt
 * may buy one product at two prices); the editor only points them out.
 *
 * @param productIds - Product of each line, in line order.
 * @returns Number of the first earlier line with the same product, or `null`, per line.
 */
function findDuplicateLines(productIds: readonly string[]): (number | null)[] {
  const firstLineByProduct = new Map<string, number>()
  return productIds.map((productId, lineIndex) => {
    if (!productId) {
      return null
    }
    const firstLine = firstLineByProduct.get(productId)
    if (firstLine === undefined) {
      firstLineByProduct.set(productId, lineIndex + 1)
      return null
    }
    return firstLine
  })
}

/** Props of the lines editor. */
interface DocumentLinesEditorProps {
  /** The document form. */
  form: UseFormReturn<DocumentFormValues, unknown, DocumentFormValues>
  /** Rules of the document type. */
  rules: DocumentTypeRules
}

/**
 * The lines of a draft as an editable table: add, change and remove lines, up to the limit of
 * the server.
 *
 * @param props - The form and the rules of the type.
 * @returns The table with its add button.
 */
export function DocumentLinesEditor({ form, rules }: DocumentLinesEditorProps) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' })
  const lines = useWatch({ control: form.control, name: 'lines' })
  const duplicateLines = findDuplicateLines(lines.map((line) => line.productId))
  const isFull = fields.length >= MAX_DOCUMENT_LINES
  const linesError =
    form.formState.errors.lines?.root?.message ?? form.formState.errors.lines?.message

  return (
    <div className="flex flex-col gap-3">
      {fields.length > 0 ? (
        <div className="bg-surface overflow-x-auto rounded-md border">
          <table
            aria-label="Lines"
            className="text-table w-full border-separate border-spacing-0 text-left"
          >
            <thead>
              <tr>
                <th scope="col" className={joinClassNames(HEADER_CLASS_NAME, 'text-right')}>
                  No
                </th>
                <th scope="col" className={HEADER_CLASS_NAME}>
                  Product
                </th>
                <th scope="col" className={joinClassNames(HEADER_CLASS_NAME, 'text-right')}>
                  Quantity
                </th>
                <th scope="col" className={HEADER_CLASS_NAME}>
                  Unit
                </th>
                {rules.priceRule !== 'none' && (
                  <>
                    <th scope="col" className={joinClassNames(HEADER_CLASS_NAME, 'text-right')}>
                      {rules.priceLabel}
                      {rules.priceRule === 'required' && (
                        <span aria-hidden="true" className="text-critical">
                          {' '}
                          *
                        </span>
                      )}
                    </th>
                    <th scope="col" className={joinClassNames(HEADER_CLASS_NAME, 'text-right')}>
                      Amount
                    </th>
                  </>
                )}
                <th scope="col" className={joinClassNames(HEADER_CLASS_NAME, 'relative')}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, lineIndex) => (
                <DocumentLineRow
                  key={field.id}
                  form={form}
                  lineIndex={lineIndex}
                  rules={rules}
                  duplicateLineNo={duplicateLines[lineIndex] ?? null}
                  onRemove={() => {
                    remove(lineIndex)
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="bg-surface text-ink-muted rounded-md border px-4 py-6 text-center">
          No lines yet. A draft may be saved without lines, but it cannot be posted.
        </p>
      )}
      {linesError && (
        <p role="alert" className="text-critical text-xs">
          {linesError}
        </p>
      )}
      <div className="flex items-center gap-4">
        <Button
          disabled={isFull}
          onClick={() => {
            append({ ...EMPTY_LINE }, { shouldFocus: true })
          }}
        >
          Add line
        </Button>
        <span className="text-ink-muted" aria-live="polite">
          {fields.length} of {MAX_DOCUMENT_LINES} lines
          {isFull && ' – the limit is reached'}
        </span>
        {rules.priceRule === 'optional' && (
          <span className="text-ink-muted">
            A line without a price is sold at the product’s selling price.
          </span>
        )}
      </div>
    </div>
  )
}
