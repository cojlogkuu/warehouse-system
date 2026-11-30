/** Props of an error banner. */
interface FormErrorProps {
  /** The problem; nothing is shown without one. */
  message?: string | undefined
}

/**
 * Banner at the top of a form or dialog that explains why an action was rejected.
 *
 * @param props - The message.
 * @returns The banner, or nothing.
 */
export function FormError({ message }: FormErrorProps) {
  if (!message) {
    return null
  }
  return (
    <p
      role="alert"
      className="border-critical-line bg-critical-soft text-critical rounded-sm border px-3 py-2"
    >
      {message}
    </p>
  )
}
