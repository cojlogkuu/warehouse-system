import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from '@/common/format'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import { FormField, type FormFieldProps } from '@/components/form-field'

/** Props of a text field: those of the frame and of an input. */
type TextFieldProps = FormFieldProps & ComponentPropsWithRef<'input'>

/**
 * A labelled single-line input. Spread the result of `register` into it.
 *
 * @param props - Texts of the field and the attributes of an input.
 * @returns The field.
 */
export function TextField({
  label,
  error,
  hint,
  isRequired,
  fieldClassName,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <FormField
      label={label}
      error={error}
      hint={hint}
      isRequired={isRequired ?? false}
      {...(fieldClassName && { fieldClassName })}
    >
      {(controlProps) => (
        <input
          type="text"
          {...inputProps}
          {...controlProps}
          aria-required={isRequired}
          className={joinClassNames(CONTROL_CLASS_NAME, 'w-full', 'h-9', className)}
        />
      )}
    </FormField>
  )
}
