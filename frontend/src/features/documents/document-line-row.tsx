import { useController, useWatch, type UseFormReturn } from 'react-hook-form'
import { computeLineAmount } from '@/common/decimal-math'
import { formatMoney, joinClassNames } from '@/common/format'
import { Button } from '@/components/button'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import type { DocumentTypeRules } from '@/features/documents/documents.constants'
import type { DocumentFormValues, LineFormValues } from '@/features/documents/documents.types'
import { ProductPicker } from '@/features/products/product-picker'

/**
 * Names a field of a line for the form.
 *
 * @param lineIndex - Position of the line, starting with 0.
 * @param fieldName - Field of the line.
 * @returns The path, such as `lines.2.quantity`.
 */
function linePath<FieldName extends keyof LineFormValues>(
  lineIndex: number,
  fieldName: FieldName,
): `lines.${number}.${FieldName}` {
  return `lines.${lineIndex.toString()}.${fieldName}` as `lines.${number}.${FieldName}`
}

/**
 * Names a whole line for the form.
 *
 * @param lineIndex - Position of the line, starting with 0.
 * @returns The path, such as `lines.2`.
 */
function lineRoot(lineIndex: number): `lines.${number}` {
  return `lines.${lineIndex.toString()}` as `lines.${number}`
}

/** Classes of a cell of the lines table. */
const CELL_CLASS_NAME = 'border-b px-2 py-2 align-top'

/** Props of a line of the editor. */
interface DocumentLineRowProps {
  /** The document form. */
  form: UseFormReturn<DocumentFormValues, unknown, DocumentFormValues>
  /** Position of the line, starting with 0. */
  lineIndex: number
  /** Rules of the document type. */
  rules: DocumentTypeRules
  /** Number of an earlier line with the same product, if any. */
  duplicateLineNo: number | null
  /** Removes the line. */
  onRemove: () => void
}

/**
 * One editable line: product, quantity, unit price by the rules of the type, and a preview of the
 * amount calculated exactly from the typed decimals.
 *
 * @param props - The form, the position and the rules.
 * @returns The table row.
 */
export function DocumentLineRow({
  form,
  lineIndex,
  rules,
  duplicateLineNo,
  onRemove,
}: DocumentLineRowProps) {
  const lineNo = lineIndex + 1
  const { field: productField } = useController({
    control: form.control,
    name: linePath(lineIndex, 'productId'),
  })
  const line = useWatch({ control: form.control, name: lineRoot(lineIndex) })
  const lineErrors = form.formState.errors.lines?.[lineIndex]
  const effectivePrice = line.unitPrice.trim() || line.sellingPrice
  const amount = effectivePrice ? computeLineAmount(line.quantity, effectivePrice) : null
  const quantityError = lineErrors?.quantity?.message
  const priceError = lineErrors?.unitPrice?.message
  const quantityId = `line-${lineNo.toString()}-quantity`
  const priceId = `line-${lineNo.toString()}-price`

  return (
    <tr className="group">
      <td className={joinClassNames(CELL_CLASS_NAME, 'figure text-ink-muted w-10 pt-4')}>
        {lineNo}
      </td>
      <td className={joinClassNames(CELL_CLASS_NAME, 'min-w-72')}>
        <ProductPicker
          ref={(inputElement) => {
            productField.ref(inputElement)
          }}
          label={`Product of line ${lineNo.toString()}`}
          isLabelHidden
          isRequired
          selectedText={line.productText}
          error={lineErrors?.productId?.message}
          onSelect={(product) => {
            const shouldValidate = form.formState.isSubmitted
            form.setValue(linePath(lineIndex, 'productId'), product.id, {
              shouldDirty: true,
              shouldValidate,
            })
            form.setValue(linePath(lineIndex, 'productText'), `${product.sku} · ${product.name}`, {
              shouldDirty: true,
            })
            form.setValue(linePath(lineIndex, 'unitCode'), product.unit.code, { shouldDirty: true })
            form.setValue(linePath(lineIndex, 'sellingPrice'), product.price, { shouldDirty: true })
          }}
        />
        {duplicateLineNo !== null && (
          <p className="text-ink-muted mt-1 text-xs">Also on line {duplicateLineNo}</p>
        )}
      </td>
      <td className={joinClassNames(CELL_CLASS_NAME, 'w-36')}>
        <input
          {...form.register(linePath(lineIndex, 'quantity'))}
          id={quantityId}
          inputMode="decimal"
          autoComplete="off"
          aria-label={`Quantity of line ${lineNo.toString()}`}
          aria-invalid={Boolean(quantityError)}
          aria-describedby={quantityError ? `${quantityId}-message` : undefined}
          className={joinClassNames(CONTROL_CLASS_NAME, 'figure h-9 w-full text-right')}
        />
        {quantityError && (
          <p id={`${quantityId}-message`} className="text-critical mt-1 text-xs">
            {quantityError}
          </p>
        )}
      </td>
      <td className={joinClassNames(CELL_CLASS_NAME, 'text-ink-muted w-14 pt-4')}>
        {line.unitCode}
      </td>
      {rules.priceRule !== 'none' && (
        <>
          <td className={joinClassNames(CELL_CLASS_NAME, 'w-40')}>
            <input
              {...form.register(linePath(lineIndex, 'unitPrice'))}
              id={priceId}
              inputMode="decimal"
              autoComplete="off"
              placeholder={
                rules.priceRule === 'optional' && line.sellingPrice
                  ? formatMoney(line.sellingPrice)
                  : undefined
              }
              aria-label={`${rules.priceLabel} of line ${lineNo.toString()}`}
              aria-required={rules.priceRule === 'required'}
              aria-invalid={Boolean(priceError)}
              aria-describedby={priceError ? `${priceId}-message` : undefined}
              className={joinClassNames(CONTROL_CLASS_NAME, 'figure h-9 w-full text-right')}
            />
            {priceError && (
              <p id={`${priceId}-message`} className="text-critical mt-1 text-xs">
                {priceError}
              </p>
            )}
          </td>
          <td className={joinClassNames(CELL_CLASS_NAME, 'figure w-32 pt-4 whitespace-nowrap')}>
            {amount ? formatMoney(amount) : <span className="text-ink-muted">—</span>}
          </td>
        </>
      )}
      <td className={joinClassNames(CELL_CLASS_NAME, 'w-px pt-4 whitespace-nowrap')}>
        <Button
          variant="danger-link"
          aria-label={`Remove line ${lineNo.toString()}`}
          onClick={onRemove}
        >
          Remove
        </Button>
      </td>
    </tr>
  )
}
