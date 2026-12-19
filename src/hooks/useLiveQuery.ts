import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

interface LiveQueryState<T> {
  data: T | undefined
  loading: boolean
  error: Error | null
}

export function useLiveQuery<T>(
  querier: () => Promise<T> | T,
  deps: unknown[] = [],
): LiveQueryState<T> {
  const [state, setState] = useState<LiveQueryState<T>>({
    data: undefined,
    loading: true,
    error: null,
  })

  useEffect(() => {
    let cancelled = false
    setState((prev) => ({ ...prev, loading: true, error: null }))

    const observable = liveQuery(querier)
    const subscription = observable.subscribe({
      next: (value) => {
        if (!cancelled) {
          setState({ data: value, loading: false, error: null })
        }
      },
      error: (error: unknown) => {
        if (!cancelled) {
          setState({
            data: undefined,
            loading: false,
            error:
              error instanceof Error
                ? error
                : new Error('Failed to load live data.'),
          })
        }
      },
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return state
}
