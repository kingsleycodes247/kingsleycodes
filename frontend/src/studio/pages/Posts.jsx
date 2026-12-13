import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { studio } from '../studioApi'
import Icon from '../../components/ui/Icon'
import { FieldInput, initialValues, toFormData } from '../forms'

export function PostList({ onChange }) {
  const [rows, setRows] = useState(null)
  useEffect(() => { studio.get('/api/studio/posts/').then(setRows) }, [])
  const remove = async (p) => {
    if (!confirm(`Delete "${p.title}"? This cannot be undone.`)) return
    await studio.del(`/api/studio/posts/${p.id}/`)
    setRows((r) => r.filter((x) => x.id !== p.id))
    onChange?.()
  }
  const label = (p) => (p.status === 'draft' ? ['Draft', 'border-white/20 text-white/65'] : p.is_live ? ['Published', 'border-brand-cyan/40 bg-brand-cyan/10 text-brand-cyan'] : ['Scheduled', 'border-brand-magenta/40 bg-brand-magenta/10 text-brand-magenta'])
  return (
    <div className="space-y-5">
      <Link to="/studio/posts/new" className="gradient-fill inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-black"><Icon name="plus" size={18} />New post</Link>
      {rows && rows.length === 0 && <p className="glass-deep rounded-3xl p-10 text-center text-white/55">No posts yet. Start with the draft outline or write your first article.</p>}
      <ul className="space-y-3">
        {(rows || []).map((p) => {
          const [text, cls] = label(p)
          return (
            <li key={p.id} className="glass-deep flex items-center gap-4 rounded-3xl p-5">
              <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${cls}`}>{text}</span>
              <Link to={`/studio/posts/${p.id}`} className="min-w-0 flex-1"><strong className="block truncate text-white hover:text-brand-cyan">{p.title}</strong><span className="block truncate text-sm text-white/45">{p.category_name || 'No category'}, {p.reading_time} min read, updated {new Date(p.updated_at).toLocaleDateString('en-GB')}</span></Link>
              {p.is_live && <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className="rounded-full p-2 text-white/50 hover:text-white" aria-label="View on site"><Icon name="external" size={18} /></a>}
              <button onClick={() => remove(p)} className="rounded-full p-2 text-white/40 hover:text-brand-magenta" aria-label={`Delete ${p.title}`}><Icon name="trash" size={18} /></button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const META = [
  { name: 'title', label: 'Title', required: true, wide: true, max: 160 },
  { name: 'slug', label: 'URL slug', help: 'Leave empty to generate it from the title.' },
  { name: 'category', label: 'Category', type: 'select', allowBlank: true, options: [] },
  { name: 'excerpt', label: 'Summary shown on cards', type: 'textarea', rows: 2, wide: true },
  { name: 'tags', label: 'Tags', help: 'Comma separated.', placeholder: 'fintech, android' },
  { name: 'status', label: 'Status', type: 'select', options: [['draft', 'Draft (hidden)'], ['published', 'Published']] },
  { name: 'published_at', label: 'Publish date', type: 'datetime', help: 'A future date schedules the post.' },
  { name: 'cover_image', label: 'Cover image', type: 'image', wide: true },
  { name: 'meta_title', label: 'SEO title', max: 70, wide: true },
  { name: 'meta_description', label: 'SEO description', type: 'textarea', rows: 2, wide: true },
]
const TOOLS = [['B', '**', '**', 'Bold'], ['I', '*', '*', 'Italic'], ['H2', '\n## ', '', 'Heading'], ['H3', '\n### ', '', 'Subheading'], ['List', '\n- ', '', 'Bullet list'], ['Quote', '\n> ', '', 'Quote'], ['Code', '\n```\n', '\n```\n', 'Code block'], ['Link', '[', '](https://)', 'Link']]

export function PostEditor({ onChange }) {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const [cats, setCats] = useState([])
  const [values, setValues] = useState(null)
  const [md, setMd] = useState('')
  const [html, setHtml] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const area = useRef(null)
  const fields = META.map((f) => (f.name === 'category' ? { ...f, options: cats.map((c) => [String(c.id), c.name]) } : f))

  useEffect(() => {
    studio.get('/api/studio/categories/').then(setCats)
    if (isNew) { setValues(initialValues(META, { status: 'draft' })); return }
    studio.get(`/api/studio/posts/${id}/`).then((p) => { setValues(initialValues(META, { ...p, category: p.category ? String(p.category) : '' })); setMd(p.content_md); setHtml(p.content_html) }).catch((e) => setMsg({ err: e.message }))
  }, [id, isNew])

  useEffect(() => {
    const t = setTimeout(() => studio.post('/api/studio/preview/', { markdown: md }).then((r) => setHtml(r.html)).catch(() => {}), 450)
    return () => clearTimeout(t)
  }, [md])

  if (!values) return <div className="h-96 animate-pulse rounded-3xl bg-white/4" aria-busy="true" />
  const set = (k) => (v) => setValues((s) => ({ ...s, [k]: v }))

  const wrap = (before, after) => {
    const el = area.current
    const [a, b] = [el.selectionStart, el.selectionEnd]
    const sel = md.slice(a, b) || 'text'
    setMd(md.slice(0, a) + before + sel + after + md.slice(b))
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + sel.length) })
  }
  const upload = async (file) => {
    if (!file) return
    const fd = new FormData(); fd.append('file', file)
    try {
      const { url } = await studio.post('/api/studio/uploads/', fd)
      const el = area.current
      setMd(md.slice(0, el.selectionStart) + `\n![${file.name.replace(/\.\w+$/, '')}](${url})\n` + md.slice(el.selectionEnd))
    } catch (e) { setMsg({ err: e.message }) }
  }
  const save = async (statusOverride) => {
    setSaving(true); setMsg(null)
    try {
      const v = { ...values, ...(statusOverride ? { status: statusOverride } : {}) }
      if (statusOverride === 'published' && !v.published_at) v.published_at = ''
      const fd = toFormData(META, v)
      fd.append('content_md', md)
      const saved = isNew ? await studio.post('/api/studio/posts/', fd) : await studio.patch(`/api/studio/posts/${id}/`, fd)
      setValues(initialValues(META, { ...saved, category: saved.category ? String(saved.category) : '' }))
      setHtml(saved.content_html)
      setMsg({ ok: statusOverride === 'published' ? 'Published' : 'Saved' })
      onChange?.()
      if (isNew) nav(`/studio/posts/${saved.id}`, { replace: true })
    } catch (e) { setMsg({ err: e.message }) } finally { setSaving(false) }
  }
  const mt = values.meta_title || values.title
  const md_ = values.meta_description || values.excerpt

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/studio/posts" className="text-sm text-white/55 hover:text-white">All posts</Link>
        <span className="ml-auto text-sm" role="status">{msg?.ok && <span className="text-brand-cyan">{msg.ok}</span>}{msg?.err && <span className="text-brand-magenta">{msg.err}</span>}</span>
        <button disabled={saving} onClick={() => save()} className="rounded-full border border-white/20 px-5 py-2.5 text-sm text-white hover:bg-white/8 disabled:opacity-50">Save</button>
        <button disabled={saving || !values.title} onClick={() => save('published')} className="gradient-fill rounded-full px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-50">Publish</button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((f) => <FieldInput key={f.name} f={f} value={values[f.name]} onChange={set(f.name)} />)}
      </div>

      <div className="glass-deep rounded-3xl p-5">
        <p className="text-xs text-white/45">Search preview</p>
        <p className="mt-2 truncate text-lg text-brand-cyan">{mt || 'Post title'}<span className={`ml-2 text-xs ${mt.length > 60 ? 'text-brand-magenta' : 'text-white/40'}`}>{mt.length}/60</span></p>
        <p className="truncate text-sm text-white/45">kingsleycodes.com/blog/{values.slug || 'your-post'}</p>
        <p className="mt-1 line-clamp-2 text-sm text-white/70">{md_ || 'Add a summary or SEO description.'}<span className={`ml-2 text-xs ${md_.length > 160 ? 'text-brand-magenta' : 'text-white/40'}`}>{md_.length}/160</span></p>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Formatting">
          {TOOLS.map(([l, a, b, t]) => <button key={l} type="button" title={t} onClick={() => wrap(a, b)} className="rounded-lg border border-white/12 px-3 py-1.5 text-sm text-white/75 hover:bg-white/8">{l}</button>)}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-sm text-white/75 hover:bg-white/8"><Icon name="upload" size={15} />Image<input type="file" accept="image/*" className="sr-only" onChange={(e) => { upload(e.target.files[0]); e.target.value = '' }} /></label>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <textarea ref={area} value={md} onChange={(e) => setMd(e.target.value)} aria-label="Article in Markdown" placeholder="Write in Markdown. Use ## for headings." className="field min-h-[34rem] font-mono text-[0.92rem] leading-relaxed" />
          <div className="glass-deep min-h-[34rem] overflow-auto rounded-xl p-6"><div className="prose-kc max-w-none! text-base!" dangerouslySetInnerHTML={{ __html: html || '<p>The preview appears here.</p>' }} /></div>
        </div>
      </div>
    </div>
  )
}
