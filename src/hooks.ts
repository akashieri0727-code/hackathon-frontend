import { useCallback, useEffect, useState } from 'react'

type State<T> = { data: T | null; error: string | null; loading: boolean }

/**
 * 読み込み中・エラー・結果をまとめて持つ。deps が変わるか reload を呼ぶと読み直す。
 * 古いリクエストの結果が後から届いても、画面には反映しない。
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<State<T>>({ data: null, error: null, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    load()
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((e: Error) => active && setState((s) => ({ ...s, error: e.message, loading: false })))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }))
    setVersion((v) => v + 1)
  }, [])

  return { ...state, reload }
}
