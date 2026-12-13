import { useEffect, useState } from 'react'
import { studio } from '../studioApi'
import Icon from '../../components/ui/Icon'
import { FormGrid, initialValues, toFormData } from '../forms'

const ICONS = ['wallet', 'mobile', 'layers', 'box', 'globe', 'spark', 'server', 'shield', 'code', 'chart'].map((i) => [i, i])
const pub = { name: 'is_published', label: 'Visible on the site', type: 'bool', default: true, toggleLabel: 'Published' }
const order = { name: 'order', label: 'Order', type: 'number', default: 0, help: 'Lower numbers appear first.' }

export const RESOURCES = {
  projects: {
    title: 'Project', plural: 'Projects', url: '/api/studio/projects/', label: (r) => r.title, sub: (r) => `${r.status.replace('_', ' ')}${r.featured ? ', featured' : ''}`,
    fields: [
      { name: 'title', label: 'Title', required: true, wide: true }, { name: 'tagline', label: 'One-line tagline', wide: true },
      { name: 'category', label: 'Category', type: 'select', options: [['website', 'Website'], ['webapp', 'Web app and SaaS'], ['mobile', 'Mobile'], ['fintech', 'Fintech and blockchain']] },
      { name: 'status', label: 'Status', type: 'select', options: [['live', 'Live (shows a visit button)'], ['private', 'Private system'], ['in_progress', 'In development'], ['case_study', 'Case study']] },
      { name: 'live_url', label: 'Website address', type: 'url', placeholder: 'https://' }, { name: 'tech_stack', label: 'Technologies', help: 'Comma separated.' },
      { name: 'role', label: 'My role' }, { name: 'client', label: 'Client' }, { name: 'year', label: 'Year' },
      { name: 'summary', label: 'Summary (shown on cards)', type: 'textarea', rows: 3, wide: true },
      { name: 'challenge', label: 'The challenge', type: 'textarea', wide: true }, { name: 'solution', label: 'What I built', type: 'textarea', wide: true },
      { name: 'results', label: 'Results', type: 'textarea', rows: 3, wide: true, help: 'One result per line.' },
      { name: 'cover_image', label: 'Cover screenshot', type: 'image', wide: true, help: 'A designed placeholder shows until you upload one.' },
      { name: 'featured', label: 'Show on the home page', type: 'bool', toggleLabel: 'Featured' }, order, pub,
    ],
  },
  products: {
    title: 'Product', plural: 'Products', url: '/api/studio/products/', label: (r) => r.name, sub: (r) => r.status.replace('_', ' '),
    fields: [
      { name: 'name', label: 'Name', required: true }, { name: 'status', label: 'Status', type: 'select', options: [['coming_soon', 'Coming soon (waitlist)'], ['beta', 'Beta'], ['live', 'Live']] },
      { name: 'tagline', label: 'Tagline', wide: true }, { name: 'description', label: 'Description', type: 'textarea', wide: true },
      { name: 'features', label: 'Features', type: 'textarea', wide: true, help: 'One per line.' }, { name: 'url', label: 'Product address (when live)', type: 'url' },
      { name: 'cover_image', label: 'Preview image', type: 'image' }, { name: 'waitlist_enabled', label: 'Waitlist form', type: 'bool', default: true, toggleLabel: 'Collect emails' }, order, pub,
    ],
  },
  services: {
    title: 'Service', plural: 'Services', url: '/api/studio/services/', label: (r) => r.title, sub: (r) => (r.is_active ? 'visible' : 'hidden'),
    fields: [
      { name: 'title', label: 'Title', required: true }, { name: 'icon', label: 'Icon', type: 'select', options: ICONS },
      { name: 'description', label: 'Description', type: 'textarea', wide: true }, { name: 'bullets', label: "What's included", type: 'textarea', wide: true, help: 'One per line.' },
      order, { name: 'is_active', label: 'Visible on the site', type: 'bool', default: true, toggleLabel: 'Visible' },
    ],
  },
  faqs: {
    title: 'Question', plural: 'FAQs', url: '/api/studio/faqs/', label: (r) => r.question, sub: (r) => (r.is_published ? 'visible' : 'hidden'),
    fields: [{ name: 'question', label: 'Question', required: true, wide: true }, { name: 'answer', label: 'Answer', type: 'textarea', wide: true }, order, pub],
  },
  testimonials: {
    title: 'Testimonial', plural: 'Testimonials', url: '/api/studio/testimonials/', label: (r) => r.name, sub: (r) => [r.role, r.company].filter(Boolean).join(' at '),
    fields: [
      { name: 'name', label: 'Name', required: true }, { name: 'role', label: 'Role' }, { name: 'company', label: 'Company' }, { name: 'avatar', label: 'Photo', type: 'image' },
      { name: 'quote', label: 'Quote', type: 'textarea', wide: true, help: 'Only add real quotes you have permission to publish. The section stays hidden until you add one.' }, order, pub,
    ],
  },
}

export default function ResourceManager({ kind, onChange }) {
  const cfg = RESOURCES[kind]
  const [rows, setRows] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | record
  const [error, setError] = useState('')
  useEffect(() => { setRows(null); setEditing(null); studio.get(cfg.url).then(setRows).catch((e) => setError(e.message)) }, [kind]) // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (r) => {
    if (!confirm(`Delete "${cfg.label(r)}"? This cannot be undone.`)) return
    await studio.del(`${cfg.url}${r.id}/`)
    setRows((x) => x.filter((i) => i.id !== r.id)); onChange?.()
  }
  const saved = (rec, isNew) => {
    setRows((x) => (isNew ? [...x, rec] : x.map((i) => (i.id === rec.id ? rec : i))).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))
    setEditing(null); onChange?.()
  }
  return (
    <div className="space-y-5">
      <button onClick={() => setEditing('new')} className="gradient-fill inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-black"><Icon name="plus" size={18} />Add {cfg.title.toLowerCase()}</button>
      {error && <p className="text-brand-magenta" role="alert">{error}</p>}
      {rows && rows.length === 0 && <p className="glass-deep rounded-3xl p-10 text-center text-white/55">Nothing here yet. Add your first {cfg.title.toLowerCase()}.</p>}
      <ul className="space-y-3">
        {(rows || []).map((r) => (
          <li key={r.id} className="glass-deep flex items-center gap-4 rounded-3xl p-5">
            <button onClick={() => setEditing(r)} className="min-w-0 flex-1 text-left"><strong className="block truncate text-white hover:text-brand-cyan">{cfg.label(r)}</strong><span className="block truncate text-sm capitalize text-white/45">{cfg.sub(r)}</span></button>
            <button onClick={() => setEditing(r)} className="rounded-full p-2 text-white/50 hover:text-white" aria-label={`Edit ${cfg.label(r)}`}><Icon name="edit" size={18} /></button>
            <button onClick={() => remove(r)} className="rounded-full p-2 text-white/40 hover:text-brand-magenta" aria-label={`Delete ${cfg.label(r)}`}><Icon name="trash" size={18} /></button>
          </li>
        ))}
      </ul>
      {editing && <Panel cfg={cfg} record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={saved} />}
    </div>
  )
}

function Panel({ cfg, record, onClose, onSaved }) {
  const [values, setValues] = useState(() => initialValues(cfg.fields, record || {}))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const fd = toFormData(cfg.fields, values)
      const rec = record ? await studio.patch(`${cfg.url}${record.id}/`, fd) : await studio.post(cfg.url, fd)
      onSaved(rec, !record)
    } catch (err) { setError(err.message); setBusy(false) }
  }
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label={`${record ? 'Edit' : 'Add'} ${cfg.title.toLowerCase()}`} className="slide-in glass-deep flex h-full w-full max-w-2xl flex-col bg-black/90">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-xl">{record ? 'Edit' : 'Add'} {cfg.title.toLowerCase()}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-white/60 hover:text-white" aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6"><FormGrid fields={cfg.fields} values={values} setValue={(k, v) => setValues((s) => ({ ...s, [k]: v }))} /></div>
        <div className="flex items-center gap-3 border-t border-white/10 px-6 py-4">
          {error && <p className="mr-auto text-sm text-brand-magenta" role="alert">{error}</p>}
          <button type="button" onClick={onClose} className="ml-auto rounded-full border border-white/20 px-5 py-2.5 text-sm text-white">Cancel</button>
          <button disabled={busy} className="gradient-fill rounded-full px-6 py-2.5 text-sm font-semibold text-black disabled:opacity-50">{busy ? 'Saving' : 'Save'}</button>
        </div>
      </form>
    </div>
  )
}
