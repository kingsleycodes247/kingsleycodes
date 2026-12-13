import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { studio } from '../studioApi'
import Icon from '../../components/ui/Icon'
import { AreaChart, BarList, C, DataTable, Donut, Funnel, Legend, VitalCard } from '../charts/charts'

const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days']]
const EVENT_LABELS = { contact_submit: 'Contact forms sent', cta_click: 'Main button clicks', project_click: 'Live site visits', product_click: 'Product clicks', waitlist_join: 'Waitlist sign-ups', resume_download: 'CV downloads', email_click: 'Email clicks', whatsapp_click: 'WhatsApp clicks', calendar_click: 'Call bookings', social_click: 'Social clicks' }

const REGION_LABELS = { us: 'US or Canada', eu: 'Europe or UK', asia: 'Asia or Middle East', africa: 'Africa', other: 'Elsewhere' }
const mmss =(s) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`)

function Kpi({ label, value, delta, hint }) {
  const up = delta > 0, flat = delta === 0 || delta == null
  return (
    <div className="glass edge rounded-3xl p-5">
      <p className="text-sm text-white/55">{label}</p>
      <p className="mt-2 font-display text-4xl font-bold tabular-nums text-white">{value}</p>
      <p className="mt-2 text-xs text-white/50">
        {delta != null && <span className={`mr-1.5 font-semibold ${flat ? '' : up ? 'text-brand-cyan' : 'text-brand-magenta'}`}>{up ? '+' : ''}{delta}%</span>}
        {hint}
      </p>
    </div>
  )
}

const Card = ({ title, children, className = '', right }) => (
  <section className={`glass-deep rounded-3xl p-6 ${className}`}>
    <div className="mb-5 flex items-center justify-between gap-3"><h2 className="font-display text-lg font-semibold tracking-normal!">{title}</h2>{right}</div>
    {children}
  </section>
)

export default function Overview() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [live, setLive] = useState(null)
  const [error, setError] = useState('')
  const [table, setTable] = useState(false)

  useEffect(() => {
    setData(null)
    studio.get(`/api/studio/analytics/overview/?days=${days}`).then(setData).catch((e) => setError(e.message))
  }, [days])
  const pollLive = useCallback(() => studio.get('/api/studio/analytics/realtime/').then(setLive).catch(() => {}), [])
  useEffect(() => { pollLive(); const t = setInterval(pollLive, 20000); return () => clearInterval(t) }, [pollLive])

  const series = [{ key: 'views', label: 'Page views', color: C.cyan }, { key: 'visitors', label: 'Visitors', color: C.magenta }]
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="glass-deep inline-flex items-center gap-3 rounded-full py-2 pl-4 pr-5 text-sm" aria-live="polite">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-brand-cyan" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-cyan" /></span>
          <strong className="text-white">{live ? live.online : '-'}</strong> online now
          {live?.pages?.[0] && <span className="hidden text-white/50 sm:inline">on {live.pages[0].path}</span>}
        </div>
        <div role="group" aria-label="Date range" className="glass-deep inline-flex rounded-full p-1">
          {RANGES.map(([d, l]) => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={`rounded-full px-4 py-1.5 text-sm transition-colors ${days === d ? 'gradient-fill font-semibold text-black' : 'text-white/65 hover:text-white'}`}>{l}</button>)}
        </div>
      </div>

      {error && <p className="text-brand-magenta" role="alert">{error}</p>}
      {!data && !error && <div className="h-96 animate-pulse rounded-3xl bg-white/4" aria-busy="true" />}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Visitors" value={data.totals.visitors} delta={data.deltas.visitors} hint="vs previous period" />
            <Kpi label="Page views" value={data.totals.views} delta={data.deltas.views} hint={`${data.totals.pages_per_visit} pages per visit`} />
            <Kpi label="Time on page" value={mmss(data.totals.engaged_s)} delta={data.deltas.engaged_s} hint="average, active tab only" />
            <Kpi label="Bounce rate" value={`${data.totals.bounce}%`} hint="single-page visits without a click" />
          </div>

          <Card title="Traffic" right={<button onClick={() => setTable((t) => !t)} className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70 hover:text-white">{table ? 'Show chart' : 'View as table'}</button>}>
            <div className="mb-4"><Legend items={series.map((s) => ({ label: s.label, color: s.color, value: s.key === 'views' ? data.totals.views : data.totals.visitors }))} /></div>
            {table ? <DataTable data={data.series} series={series} /> : <AreaChart data={data.series} series={series} />}
            {data.totals.views === 0 && <p className="mt-3 text-sm text-white/50">No traffic recorded yet. Visits appear here within seconds. Your own visits while signed in are not counted.</p>}
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Top pages" className="lg:col-span-2"><BarList rows={data.pages.map((p) => ({ ...p, label: p.path }))} valueKey="views" format={(r) => `${r.views} views, ${r.visitors} visitors`} /></Card>
            <Card title="Where visitors come from"><BarList rows={data.sources} color={C.magenta} /></Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Markets (by visitor time zone)"><BarList rows={data.regions} /></Card>
            <Card title="Devices"><Donut rows={data.devices} /></Card>
            <Card title="Countries">
              {data.countries.length ? <BarList rows={data.countries} color={C.violet} /> : <p className="text-sm text-white/50">Country data needs Cloudflare in front of the site, or a free GeoLite2 database (see the README). Markets on the left work without it.</p>}
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="From visit to enquiry"><Funnel steps={data.funnel} /></Card>
            <Card title="What visitors do">
              {data.events.length ? <BarList rows={data.events.map((e) => ({ label: EVENT_LABELS[e.name] || e.name, visitors: e.count }))} color={C.violet} /> : <p className="text-sm text-white/50">Button and link clicks will show here.</p>}
            </Card>
          </div>

          <Card title="Page speed from real visitors (75th percentile)" right={<span className="text-xs text-white/45">Google's Core Web Vitals</span>}>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">{['LCP', 'INP', 'CLS', 'FCP', 'TTFB'].map((n) => <VitalCard key={n} name={n} v={data.vitals[n]} />)}</div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title={`Enquiries in this period: ${data.leads.total}`} right={<Link to="/studio/leads" className="text-sm text-brand-cyan hover:underline">Open inbox</Link>}>
              {data.leads.total ? <BarList rows={data.leads.by_region.map((r) => ({ ...r, label: REGION_LABELS[r.label] || r.label }))} valueKey="value" color={C.cyan} /> : <p className="text-sm text-white/50">No enquiries yet in this period.</p>}
            </Card>
            <Card title="Latest visits">
              <ul className="space-y-3 text-sm">
                {(live?.recent || []).map((r, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 border-b border-white/8 pb-3 last:border-0">
                    <span className="truncate text-white">{r.path}</span>
                    <span className="shrink-0 text-white/50">{r.source}, {r.device}{r.region && r.region !== 'Unknown' ? `, ${r.region}` : ''}</span>
                  </li>
                ))}
                {!live?.recent?.length && <li className="text-white/50">Nothing yet.</li>}
              </ul>
            </Card>
          </div>
          <p className="flex items-center gap-2 pb-6 text-xs text-white/40"><Icon name="shield" size={14} />Cookie-free and IP-free: visitors are counted with a hash that resets daily, so the same person on two days counts twice.</p>
        </>
      )}
    </div>
  )
}
