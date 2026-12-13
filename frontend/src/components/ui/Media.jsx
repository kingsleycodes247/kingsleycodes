import { useMemo } from 'react'

/** Real image when one exists, otherwise `fallback`. Always sized to avoid layout shift. */
export function Photo({ src, alt = '', width, height, priority = false, className = '', fallback = null, style }) {
  if (!src) return fallback
  return (
    <img
      src={src} alt={alt} width={width} height={height} decoding="async"
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}
      className={className} style={style}
    />
  )
}

function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0
  return Math.abs(h)
}

/**
 * Designed placeholder for project covers until a real screenshot is uploaded:
 * a browser window with the project's domain and a unique composition per project.
 */
export function CoverArt({ title, url, className = '' }) {
  const seed = useMemo(() => hash(title || 'x'), [title])
  const host = (url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
  const rot = seed % 360
  const bars = [0.62, 0.9, 0.48, 0.74, 0.35]
  return (
    <div className={`relative overflow-hidden bg-[#06070b] ${className}`} aria-hidden="true">
      <div className="absolute inset-0" style={{ background: `conic-gradient(from ${rot}deg at 70% 20%, rgb(118 230 252 / .22), transparent 30%, rgb(252 54 190 / .2) 55%, transparent 80%)` }} />
      <div className="grid-lines absolute inset-0 opacity-70" />
      <div className="absolute inset-x-[9%] top-[14%] bottom-0 overflow-hidden rounded-t-xl border border-b-0 border-white/15 bg-black/55">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
          <i className="h-2 w-2 rounded-full bg-white/25" /><i className="h-2 w-2 rounded-full bg-white/25" /><i className="h-2 w-2 rounded-full bg-white/25" />
          <span className="ml-2 truncate rounded-full bg-white/8 px-3 py-0.5 text-[11px] text-white/55">{host || 'private system'}</span>
        </div>
        <div className="space-y-2 p-4">
          <div className="h-3 w-2/5 rounded-full bg-white/70" />
          <div className="h-2 w-3/5 rounded-full bg-white/20" />
          <div className="flex items-end gap-2 pt-3">
            {bars.map((b, i) => (
              <div key={i} className="w-full rounded-t-md" style={{ height: `${30 + ((seed >> i) % 4) * 6 + b * 40}px`, background: i % 2 ? 'rgb(252 54 190 / .55)' : 'rgb(118 230 252 / .6)' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const STATUS_STYLES = {
  live: 'border-brand-cyan/40 bg-brand-cyan/10 text-brand-cyan',
  private: 'border-white/20 bg-white/5 text-white/75',
  in_progress: 'border-brand-magenta/40 bg-brand-magenta/10 text-brand-magenta',
  beta: 'border-brand-magenta/40 bg-brand-magenta/10 text-brand-magenta',
  coming_soon: 'border-brand-magenta/40 bg-brand-magenta/10 text-brand-magenta',
  case_study: 'border-white/20 bg-white/5 text-white/75',
}
export function StatusChip({ status, label, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[status] || STATUS_STYLES.private} ${className}`}>
      {status === 'live' && <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />}
      {label}
    </span>
  )
}
