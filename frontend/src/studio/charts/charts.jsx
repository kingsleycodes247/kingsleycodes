import { useId, useState } from 'react'

// Brand-pinned palette on a black surface. Color never carries meaning alone: every chart has a legend or labels.
export const C = { cyan: '#76E6FC', magenta: '#FC36BE', violet: '#9B8CFF', gray: '#8B93A7' }
export const CATEGORICAL = [C.cyan, C.magenta, C.violet, C.gray]

const fmt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k` : String(Math.round(n * 10) / 10))
const niceMax = (v) => {
  if (v <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(v))
  return Math.ceil(v / p) * p
}

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/70">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-2">
          <span className="h-0.5 w-4 rounded-full" style={{ background: it.color }} />
          {it.label}
          {it.value !== undefined && <strong className="font-semibold text-white">{it.value}</strong>}
        </li>
      ))}
    </ul>
  )
}

export function AreaChart({ data, series, height = 280 }) {
  const gid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [hover, setHover] = useState(null)
  const W = 800, P = { l: 40, r: 14, t: 14, b: 28 }
  const max = niceMax(Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key]))))
  const x = (i) => P.l + (data.length < 2 ? 0 : (i * (W - P.l - P.r)) / (data.length - 1))
  const y = (v) => P.t + (1 - v / max) * (height - P.t - P.b)
  const line = (k) => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join(' ')
  const area = (k) => `${line(k)} L${x(data.length - 1)} ${height - P.b} L${x(0)} ${height - P.b} Z`
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t))
  const labelIdx = [0, Math.floor((data.length - 1) / 2), data.length - 1]
  const short = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const rel = (e.clientX - r.left) / r.width
    const i = Math.round(((rel * W - P.l) / (W - P.l - P.r)) * (data.length - 1))
    setHover(Math.min(data.length - 1, Math.max(0, i)))
  }

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={`Chart of ${series.map((s) => s.label).join(' and ')} over time`}
           onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`${gid}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={s.color} stopOpacity="0.22" /><stop offset="1" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.07)" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="rgb(255 255 255 / 0.5)">{fmt(t)}</text>
          </g>
        ))}
        {labelIdx.map((i) => data[i] && (
          <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} fontSize="11" fill="rgb(255 255 255 / 0.5)">{short(data[i].date)}</text>
        ))}
        {series.map((s) => <path key={`a${s.key}`} d={area(s.key)} fill={`url(#${gid}-${s.key})`} />)}
        {series.map((s) => <path key={s.key} d={line(s.key)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={height - P.b} stroke="rgb(255 255 255 / 0.25)" />
            {series.map((s) => <circle key={s.key} cx={x(hover)} cy={y(data[hover][s.key])} r="4.5" fill={s.color} stroke="#000" strokeWidth="2" />)}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-xl border border-white/15 bg-black/85 px-3 py-2 text-sm shadow-xl backdrop-blur"
             style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > data.length / 2 ? '-110%' : '10%'})` }}>
          <p className="text-white/55">{new Date(data[hover].date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          {series.map((s) => (
            <p key={s.key} className="flex items-center justify-between gap-4 text-white">
              <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.label}</span>
              <strong>{data[hover][s.key]}</strong>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function DataTable({ data, series }) {
  return (
    <div className="max-h-72 overflow-auto rounded-xl border border-white/10">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-black text-left text-white/55"><tr><th className="p-2.5">Date</th>{series.map((s) => <th key={s.key} className="p-2.5">{s.label}</th>)}</tr></thead>
        <tbody>{data.map((d) => <tr key={d.date} className="border-t border-white/8"><td className="p-2.5 text-white/70">{d.date}</td>{series.map((s) => <td key={s.key} className="p-2.5 tabular-nums text-white">{d[s.key]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export function BarList({ rows, color = C.cyan, labelKey = 'label', valueKey = 'visitors', empty = 'No data yet.', format }) {
  const max = Math.max(1, ...rows.map((r) => r[valueKey]))
  if (!rows.length) return <p className="text-sm text-white/45">{empty}</p>
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r[labelKey]} title={`${r[labelKey]}: ${r[valueKey]}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-white/80">{r[labelKey]}</span>
            <strong className="tabular-nums text-white">{format ? format(r) : r[valueKey]}</strong>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/8">
            <div className="bar-fill h-full rounded-r-full" style={{ width: `${(r[valueKey] / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Donut({ rows, valueKey = 'visitors', size = 168 }) {
  const total = rows.reduce((a, r) => a + r[valueKey], 0)
  const R = 62, CIRC = 2 * Math.PI * R
  const [hover, setHover] = useState(null)
  if (!total) return <p className="text-sm text-white/45">No data yet.</p>
  let acc = 0
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg width={size} height={size} viewBox="0 0 160 160" role="img" aria-label="Share of visitors">
        <g transform="rotate(-90 80 80)">
          {rows.map((r, i) => {
            const len = (r[valueKey] / total) * CIRC
            const el = (
              <circle key={r.label} cx="80" cy="80" r={R} fill="none" stroke={CATEGORICAL[i % 4]} strokeWidth={hover === i ? 22 : 18}
                strokeDasharray={`${Math.max(0, len - 2)} ${CIRC}`} strokeDashoffset={-acc} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} />
            )
            acc += len
            return el
          })}
        </g>
        <text x="80" y="78" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff">{hover !== null ? Math.round((rows[hover][valueKey] / total) * 100) + '%' : total}</text>
        <text x="80" y="96" textAnchor="middle" fontSize="11" fill="rgb(255 255 255 / 0.55)">{hover !== null ? rows[hover].label : 'visitors'}</text>
      </svg>
      <ul className="space-y-2 text-sm">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center gap-2.5 text-white/80">
            <i className="h-2.5 w-2.5 rounded-sm" style={{ background: CATEGORICAL[i % 4] }} />
            <span className="capitalize">{r.label}</span>
            <strong className="ml-auto pl-4 tabular-nums text-white">{Math.round((r[valueKey] / total) * 100)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Funnel({ steps }) {
  const top = Math.max(1, steps[0]?.value || 1)
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="flex items-baseline justify-between text-sm"><span className="text-white/80">{s.label}</span>
            <span className="tabular-nums text-white"><strong>{s.value}</strong>{i > 0 && steps[0].value > 0 && <span className="ml-2 text-white/45">{Math.round((s.value / top) * 100)}%</span>}</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/8"><div className="bar-fill h-full rounded-r-full" style={{ width: `${Math.max(2, (s.value / top) * 100)}%`, background: i === steps.length - 1 ? C.magenta : C.cyan }} /></div>
        </li>
      ))}
    </ol>
  )
}

// Google's published "good / poor" thresholds for each Core Web Vital.
const VITAL_INFO = {
  LCP: ['Largest Contentful Paint', 2500, 4000, 'ms'], INP: ['Interaction to Next Paint', 200, 500, 'ms'],
  CLS: ['Cumulative Layout Shift', 0.1, 0.25, ''], FCP: ['First Contentful Paint', 1800, 3000, 'ms'], TTFB: ['Time to First Byte', 800, 1800, 'ms'],
}
export function VitalCard({ name, v }) {
  const [label, good, poor, unit] = VITAL_INFO[name]
  const status = !v ? null : v.p75 <= good ? 'Good' : v.p75 <= poor ? 'Needs work' : 'Poor'
  const color = status === 'Good' ? C.cyan : status === 'Poor' ? C.magenta : '#fff'
  const display = !v ? '-' : unit ? (v.p75 >= 1000 ? `${(v.p75 / 1000).toFixed(2)} s` : `${Math.round(v.p75)} ms`) : v.p75.toFixed(3)
  return (
    <div className="glass-deep rounded-2xl p-4">
      <p className="text-sm text-white/55" title={label}>{name}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">{display}</p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
        {status && <i className="h-2 w-2 rounded-full" style={{ background: color }} />}{status || 'Collecting data'}
        {v && <span className="ml-auto text-white/40">{v.n} samples</span>}
      </p>
    </div>
  )
}
