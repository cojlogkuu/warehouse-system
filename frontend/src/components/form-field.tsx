import { useId, type ReactNode } from 'react'
import { joinClassNames } from '@/common/format'

/** Attributes that tie a control to its label and message. */
export interface FieldControlProps {
  /** Identifier the label points to. */
  id: string
  /** Whether the current content is rejected. */
  'aria-invalid': boolean
  /** Identifier of the hint or error text. */
  'aria-describedby': string | undefined
}

/** Props of a form field. */
export interface FormFieldProps {
  /** Label above the control. */
  label: string
  /** Why the content is rejected. */
  error?: string | undefined
  /** Advice shown while there is no error. */
  hint?: ReactNode
  /** Whether the field must be filled in. */
  isRequired?: boolean
  /** Classes of the wrapper, such as a column span. */
  fieldClassName?: string
}

/**
 * Frame of one form field: label, control, then the error or the hint.
 *
 * @param props - Texts of the field and a function that renders the control.
 * @returns The field.
 */
export function FormField({
  label,
  error,
  hint,
  isRequired,
  fieldClassName,
  children,
}: FormFieldProps & { children: (controlProps: FieldControlProps) => ReactNode }) {
  const fieldId = useId()
  const messageId = `${fieldId}-message`
  const message = error ?? hint
  return (
    <div className={joinClassNames('flex min-w-0 flex-col gap-1', fieldClassName)}>
      <label htmlFor={fieldId} className="text-[0.8125rem] font-medium">
        {label}
        {isRequired && (
          <span aria-hidden="true" className="text-critical">
            {' '}
            *
          </span>
        )}
      </label>
      {children({
        id: fieldId,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={joinClassNames('text-xs', error ? 'text-critical' : 'text-ink-muted')}
        >
          {message}
        </p>
      )}
    </div>
  )
}
