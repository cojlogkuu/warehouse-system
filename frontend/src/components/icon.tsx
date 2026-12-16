/** Outlines of the few icons of the application, on a 16 pixel grid. */
const ICON_PATHS = {
  close: 'M4 4l8 8M12 4l-8 8',
  back: 'M10 3L5 8l5 5',
  menu: 'M2 4h12M2 8h12M2 12h12',
  search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM11 11l3 3',
  ascending: 'M4 10l4-4 4 4',
  descending: 'M4 6l4 4 4-4',
  bell: 'M4 11V7a4 4 0 0 1 8 0v4l1.5 1.5h-11L4 11zM6.5 14h3',
  download: 'M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13h10',
} as const

/** Props of an icon. */
interface IconProps {
  /** Which icon. */
  name: keyof typeof ICON_PATHS
}

/**
 * A small line icon. It is decoration: the element around it carries the accessible name.
 *
 * @param props - Name of the icon.
 * @returns The icon.
 */
export function Icon({ name }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
