import { createContext, useContext, useEffect, useState } from 'react'
import { api, getBoot } from './api'

const SiteContext = createContext(null)

export function SiteProvider({ children }) {
  const [data, setData] = useState(() => getBoot()?.bootstrap ?? null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (data) return
    api.get('/api/bootstrap/').then(setData).catch(() => setFailed(true))
  }, [data])

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center bg-black text-center text-white/70">
        {failed ? (
          <div>
            <p className="font-display text-2xl text-white">The site could not load.</p>
            <button className="mt-4 rounded-full border border-white/20 px-5 py-2" onClick={() => location.reload()}>
              Reload the page
            </button>
          </div>
        ) : (
          <span className="h-3 w-3 animate-ping rounded-full bg-brand-cyan" aria-label="Loading" />
        )}
      </div>
    )
  }
  return <SiteContext.Provider value={data}>{children}</SiteContext.Provider>
}

export const useSite = () => useContext(SiteContext)
