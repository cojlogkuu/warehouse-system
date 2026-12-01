import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { z } from 'zod'
import { toApiError, type ApiError } from '@/api/api-error'
import { REASON_LABELS, WRITE_OFF_REASONS } from '@/common/constants'
import { computeLineAmount, sumMoneyAmounts } from '@/common/decimal-math'
import { formatMoney, todayCalendarDate } from '@/common/format'
import {
  moneyAmount,
  optionalText,
  pickDirtyFields,
  quantityAmount,
  toNullableText,
} from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { Button } from '@/components/button'
import { ErrorState } from '@/components/error-state'
import { FormError } from '@/components/form-error'
import { LoadingState } from '@/components/loading-state'
import { Panel } from '@/components/panel'
import { SelectField } from '@/components/select-field'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { counterpartyListQuery } from '@/features/counterparties/counterparties.api'
import { DocumentLinesEditor } from '@/features/documents/document-lines-editor'
import { createDocument, updateDocument } from '@/features/documents/documents.api'
import {
  DOCUMENT_TYPE_RULES,
  EMPTY_LINE,
  type DocumentTypeRules,
} from '@/features/documents/documents.constants'
import type {
  DocumentChanges,
  DocumentFormValues,
  DocumentLinePayload,
  DocumentType,
  LineFormValues,
  StockDocument,
} from '@/features/documents/documents.types'

/** Longest comment the server accepts. */
const MAX_COMMENT_LENGTH = 2000

/** A calendar date as the date input writes it. */
const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Message of a price that is not a valid amount. */
const PRICE_MESSAGE = 'Enter an amount such as 12.50 (no sign, at most 2 decimal places)'

/**
 * Describes the valid values of the editor for one document type, with the rules of the server.
 *
 * @param rules - Rules of the document type.
 * @param today - Today's date; a document date must not be later.
 * @returns The schema.
 */
function buildDocumentSchema(rules: DocumentTypeRules, today: string) {
  const unitPrice =
    rules.priceRule === 'required'
      ? z.string().trim().min(1, `Enter the ${rules.priceLabel.toLowerCase()}`).pipe(moneyAmount)
      : rules.priceRule === 'optional'
        ? z
            .string()
            .trim()
            .refine((priceText) => priceText === '' || moneyAmount.safeParse(priceText).success, {
              message: PRICE_MESSAGE,
            })
        : z.string()
  return z.object({
    documentDate: z
      .string()
      .regex(CALENDAR_DATE_PATTERN, 'Enter the date')
      .refine((dateText) => dateText <= today, 'The date must not be in the future'),
    counterpartyId: z.string(),
    writeOffReason: z.string(),
    comment: optionalText(MAX_COMMENT_LENGTH),
    lines: z.array(
      z.object({
        productId: z.string().min(1, 'Choose a product'),
        productText: z.string(),
        unitCode: z.string(),
        sellingPrice: z.string(),
        quantity: z
          .string()
          .trim()
          .min(1, 'Enter the quantity')
          .pipe(quantityAmount)
          .refine((quantityText) => /[1-9]/.test(quantityText), 'Enter a quantity above 0'),
        unitPrice,
      }),
    ),
  })
}

/**
 * Takes the editable values of a draft, or the defaults of a new one: today's date and one empty
 * line.
 *
 * @param savedDocument - The draft to edit, if any.
 * @param today - Today's date.
 * @returns The values of the form.
 */
function toFormValues(savedDocument: StockDocument | undefined, today: string): DocumentFormValues {
  if (!savedDocument) {
    return {
      documentDate: today,
      counterpartyId: '',
      writeOffReason: '',
      comment: '',
      lines: [{ ...EMPTY_LINE }],
    }
  }
  return {
    documentDate: savedDocument.documentDate,
    counterpartyId: savedDocument.counterparty?.id ?? '',
    writeOffReason: savedDocument.writeOffReason ?? '',
    comment: savedDocument.comment ?? '',
    lines: savedDocument.lines.map((line) => ({
      productId: line.product.id,
      productText: `${line.product.sku} · ${line.product.name}`,
      unitCode: line.unitCode,
      sellingPrice: '',
      quantity: line.quantity,
      unitPrice: line.unitPrice ?? '',
    })),
  }
}

/**
 * Builds the header fields of a request from the form, only those the type has.
 *
 * @param formValues - Values of the form.
 * @param rules - Rules of the document type.
 * @returns The header part of the request.
 */
function toHeaderChanges(
  formValues: DocumentFormValues,
  rules: DocumentTypeRules,
): Omit<DocumentChanges, 'lines'> {
  return {
    documentDate: formValues.documentDate,
    comment: toNullableText(formValues.comment),
    ...(rules.counterpartyLabel !== null && {
      counterpartyId: toNullableText(formValues.counterpartyId),
    }),
    ...(rules.hasReason && {
      writeOffReason:
        WRITE_OFF_REASONS.find((reason) => reason === formValues.writeOffReason) ?? null,
    }),
  }
}

/**
 * Builds the lines of a request. A shipment line without a price is sent without one, so that the
 * server uses the selling price; a write-off line never has a price.
 *
 * @param lines - Lines of the form.
 * @param rules - Rules of the document type.
 * @returns The lines of the request.
 */
function toLinePayloads(lines: LineFormValues[], rules: DocumentTypeRules): DocumentLinePayload[] {
  return lines.map((line) => ({
    productId: line.productId,
    quantity: line.quantity,
    ...(rules.priceRule !== 'none' && line.unitPrice !== '' && { unitPrice: line.unitPrice }),
  }))
}

/**
 * Finds the line a server message is about: "Line 3 ..." concerns the price of line 3, "Product
 * SKU-1 is inactive" the product of the line with that SKU.
 *
 * @param message - Message of the server.
 * @param lines - Lines of the form when it was sent.
 * @returns The field of the line, or `undefined`.
 */
function locateLineField(
  message: string,
  lines: LineFormValues[],
): Path<DocumentFormValues> | undefined {
  const lineMatch = /^Line (\d+)\b/.exec(message)
  if (lineMatch) {
    return `lines.${(Number(lineMatch[1]) - 1).toString()}.unitPrice` as Path<DocumentFormValues>
  }
  const productKey = /^Product (\S+) (?:is inactive|not found)/.exec(message)?.[1]
  const lineIndex = productKey
    ? lines.findIndex(
        (line) => line.productId === productKey || line.productText.startsWith(`${productKey} · `),
      )
    : -1
  return lineIndex >= 0
    ? (`lines.${lineIndex.toString()}.productId` as Path<DocumentFormValues>)
    : undefined
}

/** Props of the document editor. */
interface DocumentEditorProps {
  /** Type of the document. */
  documentType: DocumentType
  /** The draft to edit; omitted for a new one. */
  savedDocument?: StockDocument | undefined
  /** Whether a more important action exists on the page, so that saving is not the primary one. */
  isSaveSecondary?: boolean
  /** Runs after the server has stored the draft. */
  onSaved: (savedDocument: StockDocument) => void
  /** Runs when the draft has been changed or removed by someone else meanwhile. */
  onStale?: (staleError: ApiError) => void
  /** Reports whether the form holds unsaved input. */
  onDirtyChange: (isDirty: boolean) => void
}

/**
 * The form of a draft: date, counterparty or reason, comment and the lines. Amounts are previewed
 * with exact decimal arithmetic; after saving, the server's total is shown next to the preview.
 *
 * @param props - Type, the saved draft and the handlers.
 * @returns The form.
 */
export function DocumentEditor({
  documentType,
  savedDocument,
  isSaveSecondary,
  onSaved,
  onStale,
  onDirtyChange,
}: DocumentEditorProps) {
  const rules = DOCUMENT_TYPE_RULES[documentType]
  const [today] = useState(todayCalendarDate)
  const [initialValues] = useState(() => toFormValues(savedDocument, today))
  const [documentSchema] = useState(() => buildDocumentSchema(rules, today))
  const form = useForm<DocumentFormValues, unknown, DocumentFormValues>({
    resolver: zodResolver(documentSchema),
    defaultValues: initialValues,
  })
  const { errors, dirtyFields, isDirty } = form.formState
  const lines = useWatch({ control: form.control, name: 'lines' })
  const hasCounterparty = rules.counterpartyLabel !== null
  const counterpartyList = useQuery({
    ...counterpartyListQuery({ isActive: true }),
    enabled: hasCounterparty,
  })
  const currentCounterparty = savedDocument?.counterparty
  const counterpartyOptions = (counterpartyList.data ?? []).filter((counterparty) =>
    rules.counterpartyTypes.includes(counterparty.type),
  )
  // The saved counterparty stays choosable even if it no longer qualifies; posting checks it
  const isCurrentListed =
    !currentCounterparty ||
    counterpartyOptions.some((counterparty) => counterparty.id === currentCounterparty.id)

  useEffect(() => {
    onDirtyChange(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(
    () => () => {
      onDirtyChange(false)
    },
    [onDirtyChange],
  )

  /**
   * Sends the draft: all values for a new one, only the changes for an existing one.
   *
   * @param formValues - Checked values of the form.
   * @returns The stored draft.
   * @throws ApiError if the server rejects the values or the state.
   */
  async function saveDraft(formValues: DocumentFormValues): Promise<StockDocument> {
    const headerChanges = toHeaderChanges(formValues, rules)
    const linePayloads = toLinePayloads(formValues.lines, rules)
    try {
      if (!savedDocument) {
        return await createDocument({ type: documentType, ...headerChanges, lines: linePayloads })
      }
      const isLinesChanged =
        JSON.stringify(linePayloads) !== JSON.stringify(toLinePayloads(initialValues.lines, rules))
      return await updateDocument(savedDocument.id, {
        ...pickDirtyFields(headerChanges, dirtyFields),
        ...(isLinesChanged && { lines: linePayloads }),
      })
    } catch (error) {
      const apiError = toApiError(error)
      if (savedDocument && (apiError.kind === 'conflict' || apiError.kind === 'not-found')) {
        onStale?.(apiError)
      }
      throw error
    }
  }

  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: saveDraft,
    onSaved,
    fieldMessages: { counterpartyId: /counterparty/i, writeOffReason: /reason/i },
    locateField: (message) => locateLineField(message, form.getValues('lines')),
  })

  const previewAmounts = lines.flatMap((line) => {
    const effectivePrice =
      rules.priceRule === 'none' ? '' : line.unitPrice.trim() || line.sellingPrice
    const amount = effectivePrice ? computeLineAmount(line.quantity, effectivePrice) : null
    return amount ? [amount] : []
  })

  // The select must have its options before the form sets the saved counterparty on it
  if (hasCounterparty && !counterpartyList.data) {
    return counterpartyList.error ? (
      <ErrorState error={counterpartyList.error} onRetry={() => void counterpartyList.refetch()} />
    ) : (
      <LoadingState />
    )
  }

  return (
    <form noValidate onSubmit={submitForm} className="flex flex-col gap-4">
      <FormError message={formError} />
      <Panel title="Header">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            {...form.register('documentDate')}
            label="Document date"
            type="date"
            max={today}
            isRequired
            hint="Printed on the document. Stock changes when the document is posted."
            error={errors.documentDate?.message}
          />
          {hasCounterparty ? (
            <SelectField
              {...form.register('counterpartyId')}
              label={rules.counterpartyLabel ?? ''}
              hint="Needed for posting; a draft may leave it open."
              error={errors.counterpartyId?.message}
            >
              <option value="">Not chosen yet</option>
              {!isCurrentListed && (
                <option value={currentCounterparty.id}>
                  {currentCounterparty.name} (no longer allowed)
                </option>
              )}
              {counterpartyOptions.map((counterparty) => (
                <option key={counterparty.id} value={counterparty.id}>
                  {counterparty.name}
                </option>
              ))}
            </SelectField>
          ) : (
            <SelectField
              {...form.register('writeOffReason')}
              label="Reason"
              hint="Needed for posting. Explain an “Other” reason in the comment."
              error={errors.writeOffReason?.message}
            >
              <option value="">Not chosen yet</option>
              {WRITE_OFF_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REASON_LABELS[reason]}
                </option>
              ))}
            </SelectField>
          )}
          <TextArea
            {...form.register('comment')}
            label="Comment"
            fieldClassName="sm:col-span-2"
            maxLength={MAX_COMMENT_LENGTH}
            error={errors.comment?.message}
          />
        </div>
      </Panel>
      <Panel title="Lines">
        <DocumentLinesEditor form={form} rules={rules} />
      </Panel>
      <div className="bg-paper border-line-strong sticky bottom-0 z-10 -mx-6 flex flex-wrap items-center justify-between gap-4 border-t px-6 py-3 lg:-mx-8 lg:px-8">
        <dl className="flex flex-wrap gap-x-8 gap-y-1">
          {rules.priceRule !== 'none' && (
            <div>
              <dt className="caption-label">Total of the lines</dt>
              <dd className="figure text-section">
                {formatMoney(sumMoneyAmounts(previewAmounts))}
              </dd>
            </div>
          )}
          {savedDocument && rules.priceRule !== 'none' && (
            <div>
              <dt className="caption-label">Saved total</dt>
              <dd className="figure text-section text-ink-muted">
                {formatMoney(savedDocument.totalAmount)}
              </dd>
            </div>
          )}
        </dl>
        <div className="flex items-center gap-4">
          {isDirty && savedDocument && (
            <span className="text-caution" role="status">
              Unsaved changes
            </span>
          )}
          <Button
            type="submit"
            variant={isSaveSecondary ? 'secondary' : 'primary'}
            isBusy={isSaving}
            disabled={Boolean(savedDocument) && !isDirty}
          >
            {isSaving ? 'Saving…' : savedDocument ? 'Save draft' : 'Create draft'}
          </Button>
        </div>
      </div>
    </form>
  )
}
