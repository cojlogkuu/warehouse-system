import type { ReactNode } from 'react'
import { joinClassNames } from '@/common/format'

const TAG_TONES = {
  neutral: 'border-line-strong bg-surface text-ink-muted',
  accent: 'border-accent/40 bg-accent-soft text-accent',
  positive: 'border-positive-line bg-positive-soft text-positive',
  caution: 'border-caution-line bg-caution-soft text-caution',
  critical: 'border-critical-line bg-critical-soft text-critical',
} as const

/** Props of a tag. */
interface TagProps {
  /** Meaning of the colour. */
  tone?: keyof typeof TAG_TONES
  /** Text of the tag. */
  children: ReactNode
}

/**
 * A small status label with a thin border and a muted colour.
 *
 * @param props - Tone and text.
 * @returns The tag.
 */
export function Tag({ tone = 'neutral', children }: TagProps) {
  return (
    <span
      className={joinClassNames(
        'inline-block rounded-sm border px-1.5 text-xs leading-[1.125rem] whitespace-nowrap',
        TAG_TONES[tone],
      )}
    >
      {children}
    </span>
  )
}
