import { useEffect, useState } from 'react'

/**
 * Follows a value only after it has stopped changing, so that typing does not send a request per
 * key.
 *
 * @param latestValue - Value that changes often.
 * @param delayMs - Quiet time before the change is passed on.
 * @returns The value as it was when it last stayed still.
 */
export function useDebouncedValue<Value>(latestValue: Value, delayMs: number): Value {
  const [settledValue, setSettledValue] = useState(latestValue)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSettledValue(latestValue)
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
    }
  }, [latestValue, delayMs])
  return settledValue
}
