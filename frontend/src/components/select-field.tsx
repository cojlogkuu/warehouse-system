import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from '@/common/format'
import { CONTROL_CLASS_NAME } from '@/components/control-styles'
import { FormField, type FormFieldProps } from '@/components/form-field'

/** Props of a select field: those of the frame and of a select. */
type SelectFieldProps = FormFieldProps & ComponentPropsWithRef<'select'>

/**
 * A labelled native select. The options are its children.
 *
 * @param props - Texts of the field, the options and the attributes of a select.
 * @returns The field.
 */
export function SelectField({
  label,
  error,
  hint,
  isRequired,
  fieldClassName,
  className,
  ...selectProps
}: SelectFieldProps) {
  return (
    <FormField
      label={label}
      error={error}
      hint={hint}
      isRequired={isRequired ?? false}
      {...(fieldClassName && { fieldClassName })}
    >
      {(controlProps) => (
        <select
          {...selectProps}
          {...controlProps}
          aria-required={isRequired}
          className={joinClassNames(CONTROL_CLASS_NAME, 'w-full', 'h-9 pr-8', className)}
        />
      )}
    </FormField>
  )
}
