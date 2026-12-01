import { formatQuantity, joinClassNames } from '@/common/format'

/** Colours of the bars by kind of movement. */
const BAR_TONES = {
  positive: 'bg-positive',
  caution: 'bg-caution',
  critical: 'bg-critical',
} as const

/** Props of a quantity with its bar. */
interface QuantityBarProps {
  /** The quantity as a decimal string; a negative one (a reversal) is drawn by its size. */
  quantityText: string
  /** Largest size in the same table; it fills the whole bar. */
  largestQuantity: number
  /** Colour of the bar. */
  tone: keyof typeof BAR_TONES
}

/**
 * A quantity with a thin bar below it whose length compares it with the largest one of its
 * table. The figure is the exact string; the bar is only a hint.
 *
 * @param props - The quantity, the scale and the colour.
 * @returns The figure with its bar.
 */
export function QuantityBar({ quantityText, largestQuantity, tone }: QuantityBarProps) {
  const size = Math.abs(Number(quantityText))
  const sharePercent = largestQuantity > 0 ? Math.min((size / largestQuantity) * 100, 100) : 0
  return (
    <div className="flex flex-col items-end gap-1">
      <span className={joinClassNames(size === 0 && 'text-ink-subtle')}>
        {formatQuantity(quantityText)}
      </span>
      <span aria-hidden="true" className="bg-surface-sunken block h-1 w-24 rounded-sm">
        <span
          className={joinClassNames('block h-1 rounded-sm', BAR_TONES[tone])}
          style={{ width: `${sharePercent.toFixed(1)}%` }}
        />
      </span>
    </div>
  )
}
