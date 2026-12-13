import { useEffect, useState } from 'react'
import { studio } from '../studioApi'
import Icon from '../../components/ui/Icon'

const STATUS = [['new', 'New'], ['read', 'Read'], ['replied', 'Replied'], ['archived', 'Archived']]
const chip = { new: 'border-brand-magenta/40 bg-brand-magenta/10 text-brand-magenta', read: 'border-white/20 text-white/70', replied: 'border-brand-cyan/40 bg-brand-cyan/10 text-brand-cyan', archived: 'border-white/10 text-white/40' }

export default function Leads({ onChange }) {
  const [rows, setRows] = useState(null)
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')

  const load = () => studio.get(`/api/studio/leads/${filter ? `?status=${filter}` : ''}`).then(setRows).catch((e) => setError(e.message))
  useEffect(() => { setRows(null); load() }, [filter]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = async (lead, patch) => {
    const saved = await studio.patch(`/api/studio/leads/${lead.id}/`, patch)
    setRows((rs) => rs.map((r) => (r.id === lead.id ? saved : r)))
    onChange?.()
  }
  const remove = async (lead) => {
    if (!confirm(`Delete the enquiry from ${lead.name}? This cannot be undone.`)) return
    await studio.del(`/api/studio/leads/${lead.id}/`)
    setRows((rs) => rs.filter((r) => r.id !== lead.id))
    onChange?.()
  }
  const toggle = (lead) => {
    setOpen(open === lead.id ? null : lead.id)
    if (lead.status === 'new') update(lead, { status: 'read' })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {[['', 'All'], ...STATUS].map(([k, l]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)} className={`rounded-full border px-4 py-1.5 text-sm ${filter === k ? 'gradient-fill border-transparent font-semibold text-black' : 'border-white/15 text-white/70 hover:text-white'}`}>{l}</button>)}
      </div>
      {error && <p className="text-brand-magenta" role="alert">{error}</p>}
      {rows && rows.length === 0 && <p className="glass-deep rounded-3xl p-10 text-center text-white/55">No enquiries here yet. They appear the moment someone sends the contact form or joins a waitlist.</p>}
      <ul className="space-y-3">
        {(rows || []).map((l) => (
          <li key={l.id} className="glass-deep overflow-hidden rounded-3xl">
            <button onClick={() => toggle(l)} aria-expanded={open === l.id} className="flex w-full items-center gap-4 p-5 text-left hover:bg-white/[0.03]">
              <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${chip[l.status]}`}>{l.status}</span>
              <span className="min-w-0 flex-1"><strong className="block truncate text-white">{l.name}{l.company ? `, ${l.company}` : ''}</strong><span className="block truncate text-sm text-white/50">{l.source === 'waitlist' ? `Waitlist: ${l.product}` : l.project_type_label || 'General enquiry'}{l.region_label ? `, ${l.region_label}` : ''}</span></span>
              <span className="hidden shrink-0 text-sm text-white/45 sm:block">{new Date(l.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              <Icon name="chevron" className={`shrink-0 text-white/40 transition-transform ${open === l.id ? 'rotate-180' : ''}`} />
            </button>
            {open === l.id && (
              <div className="space-y-5 border-t border-white/10 p-5">
                <dl className="grid gap-4 text-sm sm:grid-cols-4">
                  <div><dt className="text-white/45">Email</dt><dd className="break-all text-white">{l.email}</dd></div>
                  <div><dt className="text-white/45">Budget</dt><dd className="text-white">{l.budget_label || 'Not given'}</dd></div>
                  <div><dt className="text-white/45">Region</dt><dd className="text-white">{l.region_label || 'Not given'}</dd></div>
                  <div><dt className="text-white/45">Received</dt><dd className="text-white">{new Date(l.created_at).toLocaleString('en-GB')}</dd></div>
                </dl>
                {l.message && <p className="whitespace-pre-wrap rounded-2xl bg-white/4 p-4 text-white/85">{l.message}</p>}
                <label className="block text-sm text-white/60">Private notes<textarea className="field mt-1.5" rows={2} defaultValue={l.notes} onBlur={(e) => e.target.value !== l.notes && update(l, { notes: e.target.value })} /></label>
                <div className="flex flex-wrap items-center gap-2">
                  <a className="gradient-fill inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-black" href={`mailto:${l.email}?subject=${encodeURIComponent('Re: your enquiry')}`} onClick={() => l.status !== 'replied' && update(l, { status: 'replied' })}><Icon name="mail" size={16} />Reply by email</a>
                  {STATUS.filter(([k]) => k !== l.status).map(([k, label]) => <button key={k} onClick={() => update(l, { status: k })} className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 hover:text-white">Mark {label.toLowerCase()}</button>)}
                  <button onClick={() => remove(l)} className="ml-auto inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm text-brand-magenta hover:bg-brand-magenta/10"><Icon name="trash" size={16} />Delete</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
