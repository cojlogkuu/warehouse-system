import { useId, type ComponentPropsWithRef } from 'react'
import { joinClassNames } from '@/common/format'

/** Props of a checkbox field. */
interface CheckboxFieldProps extends ComponentPropsWithRef<'input'> {
  /** Label next to the box. */
  label: string
  /** Explanation below the label. */
  hint?: string
  /** Classes of the wrapper. */
  fieldClassName?: string
}

/**
 * A labelled checkbox with an optional explanation.
 *
 * @param props - Texts of the field and the attributes of an input.
 * @returns The field.
 */
export function CheckboxField({ label, hint, fieldClassName, ...inputProps }: CheckboxFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`
  return (
    <div className={joinClassNames('flex items-start gap-2', fieldClassName)}>
      <input
        {...inputProps}
        id={fieldId}
        type="checkbox"
        aria-describedby={hint ? hintId : undefined}
        className="accent-accent mt-0.5 size-4"
      />
      <div>
        <label htmlFor={fieldId} className="font-medium">
          {label}
        </label>
        {hint && (
          <p id={hintId} className="text-ink-muted text-xs">
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}
