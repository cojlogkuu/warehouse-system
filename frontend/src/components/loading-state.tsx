/** Widths of the placeholder lines, uneven like real rows. */
const LINE_WIDTHS = ['w-11/12', 'w-4/5', 'w-full', 'w-2/3', 'w-10/12']

/** Props of a loading state. */
interface LoadingStateProps {
  /** What is being loaded. */
  label?: string
}

/**
 * Quiet placeholder shown while content is on its way.
 *
 * @param props - Caption of the placeholder.
 * @returns A caption above ruled placeholder lines.
 */
export function LoadingState({ label = 'Loading' }: LoadingStateProps) {
  return (
    <div role="status" className="w-full px-4 py-4">
      <p className="caption-label">{label}…</p>
      <div aria-hidden="true" className="mt-2 motion-safe:animate-pulse">
        {LINE_WIDTHS.map((width) => (
          <div key={width} className="border-line flex h-9 items-center border-b">
            <div className={`bg-surface-sunken h-3 rounded-sm ${width}`} />
          </div>
        ))}
      </div>
    </div>
  )
}
