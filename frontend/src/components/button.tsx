import type { ComponentPropsWithRef } from 'react'
import { joinClassNames } from '@/common/format'
import { buttonClassName, type ButtonSize, type ButtonVariant } from '@/components/control-styles'

/** Props of a button. */
interface ButtonProps extends ComponentPropsWithRef<'button'> {
  /** How much the button stands out. */
  variant?: ButtonVariant
  /** Height of the button. */
  size?: ButtonSize
  /** Whether its action is running; the button cannot be pressed meanwhile. */
  isBusy?: boolean
}

/**
 * The button of the application. It does not submit a form unless `type="submit"` is given.
 *
 * @param props - Variant, size, busy state and the attributes of a button.
 * @returns The button.
 */
export function Button({
  variant = 'secondary',
  size = 'regular',
  isBusy = false,
  type = 'button',
  disabled,
  className,
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      {...buttonProps}
      type={type}
      disabled={disabled === true || isBusy}
      aria-busy={isBusy}
      className={joinClassNames(buttonClassName(variant, size), className)}
    />
  )
}
