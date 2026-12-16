import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from '@/common/format'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import { FormField, type FormFieldProps } from '@/components/form-field'

/** Props of a text area: those of the frame and of a text area. */
type TextAreaProps = FormFieldProps & ComponentPropsWithRef<'textarea'>

/**
 * A labelled multi-line input.
 *
 * @param props - Texts of the field and the attributes of a text area.
 * @returns The field.
 */
export function TextArea({
  label,
  error,
  hint,
  isRequired,
  fieldClassName,
  className,
  ...textAreaProps
}: TextAreaProps) {
  return (
    <FormField
      label={label}
      error={error}
      hint={hint}
      isRequired={isRequired ?? false}
      {...(fieldClassName && { fieldClassName })}
    >
      {(controlProps) => (
        <textarea
          rows={3}
          {...textAreaProps}
          {...controlProps}
          aria-required={isRequired}
          className={joinClassNames(CONTROL_CLASS_NAME, 'w-full', 'py-2', className)}
        />
      )}
    </FormField>
  )
}
