import { useCallback, useEffect, useState } from 'react'

// Runs an api.js function and keeps its result. `load` must be a stable function.
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true })

  const reload = useCallback(async () => {
    try {
      setState({ data: await load(), error: null, loading: false })
    } catch (error) {
      setState({ data: null, error, loading: false })
    }
  }, [load])

  useEffect(() => {
    let active = true
    load().then(
      (data) => active && setState({ data, error: null, loading: false }),
      (error) => active && setState({ data: null, error, loading: false }),
    )
    return () => {
      active = false
    }
  }, [load])

  // Changes the loaded data without asking the server, for instant updates.
  const setData = useCallback((update) => {
    setState((current) => ({ ...current, data: update(current.data) }))
  }, [])

  // For "Try again" buttons: shows the loading message first.
  function retry() {
    setState({ data: null, error: null, loading: true })
    return reload()
  }

  return { ...state, reload, retry, setData }
}
