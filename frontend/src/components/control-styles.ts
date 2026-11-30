import { joinClassNames } from '@/common/format'

/** How much a button stands out. */
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'link' | 'danger-link'

/** Height of a button. */
export type ButtonSize = 'regular' | 'small'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border border-accent bg-accent text-surface hover:bg-accent-hover',
  secondary: 'border border-field bg-surface text-ink hover:bg-surface-sunken',
  danger: 'border border-critical bg-critical text-surface hover:bg-critical-hover',
  link: 'text-accent underline-offset-4 hover:underline',
  'danger-link': 'text-critical underline-offset-4 hover:underline',
}

const BUTTON_SIZES: Record<ButtonSize, string> = {
  regular: 'h-9 px-4',
  small: 'h-8 px-3',
}

/** Look shared by text inputs, selects and text areas. */
export const CONTROL_CLASS_NAME =
  'rounded-sm border border-field bg-surface px-3 text-ink aria-invalid:border-critical disabled:border-line disabled:bg-surface-sunken disabled:text-ink-subtle'

/**
 * Builds the classes of a button or of a link that looks like one.
 *
 * @param variant - How much it stands out.
 * @param size - Its height; link variants have none.
 * @returns The class attribute.
 */
export function buttonClassName(variant: ButtonVariant, size: ButtonSize): string {
  const isLink = variant === 'link' || variant === 'danger-link'
  return joinClassNames(
    'inline-flex items-center justify-center gap-2 rounded-sm font-medium whitespace-nowrap',
    'disabled:cursor-default disabled:no-underline disabled:opacity-55',
    BUTTON_VARIANTS[variant],
    !isLink && BUTTON_SIZES[size],
  )
}
