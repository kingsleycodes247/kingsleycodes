import { useEffect, useState } from 'react'
import { api, takeDetail } from './api'

/** Loads one record. Uses the copy Django inlined into the page on first load when available. */
export function useRecord(kind, slug, url) {
  const [state, setState] = useState(() => {
    const inline = takeDetail(kind, slug)
    return inline ? { data: inline, loading: false, error: null } : { data: null, loading: true, error: null }
  })
  useEffect(() => {
    if (state.data && state.data.slug === slug) return
    let live = true
    setState({ data: null, loading: true, error: null })
    api.get(url).then((data) => live && setState({ data, loading: false, error: null }))
      .catch((error) => live && setState({ data: null, loading: false, error }))
    return () => { live = false }
  }, [slug]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}
