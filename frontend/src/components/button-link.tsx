import { Link, type LinkProps } from 'react-router'
import { joinClassNames } from '@/common/format'
import { buttonClassName, type ButtonSize, type ButtonVariant } from '@/components/control-styles'

/** Props of a link that looks like a button. */
interface ButtonLinkProps extends LinkProps {
  /** How much the link stands out. */
  variant?: ButtonVariant
  /** Height of the link. */
  size?: ButtonSize
}

/**
 * A navigation that looks like a button, such as "New product" in a page header.
 *
 * @param props - Variant, size and the props of a router link.
 * @returns The link.
 */
export function ButtonLink({
  variant = 'secondary',
  size = 'regular',
  className,
  ...linkProps
}: ButtonLinkProps) {
  return (
    <Link {...linkProps} className={joinClassNames(buttonClassName(variant, size), className)} />
  )
}
