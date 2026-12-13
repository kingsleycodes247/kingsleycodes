import { useRef } from 'react'
import Icon from '../components/ui/Icon'

export const toLocalInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

/** Builds FormData from a field schema. Image fields: File = new upload, null = remove, string = unchanged. */
export function toFormData(fields, values) {
  const fd = new FormData()
  for (const f of fields) {
    const v = values[f.name]
    if (f.type === 'image' || f.type === 'file') {
      if (v instanceof File) fd.append(f.name, v)
      else if (v === null) fd.append(f.name, '')
    } else if (f.type === 'bool') fd.append(f.name, v ? 'true' : 'false')
    else if (f.type === 'datetime') fd.append(f.name, v ? new Date(v).toISOString() : '')
    else if (v !== undefined && v !== null) fd.append(f.name, v)
  }
  return fd
}

export function initialValues(fields, record = {}) {
  const out = {}
  for (const f of fields) {
    const v = record[f.name]
    if (f.type === 'datetime') out[f.name] = toLocalInput(v)
    else if (f.type === 'bool') out[f.name] = v ?? f.default ?? false
    else if (f.type === 'image' || f.type === 'file') out[f.name] = v ?? null
    else out[f.name] = v ?? f.default ?? ''
  }
  return out
}

function ImageInput({ f, value, onChange }) {
  const input = useRef(null)
  const preview = value instanceof File ? URL.createObjectURL(value) : value
  const isImage = f.type === 'image'
  return (
    <div className="flex items-center gap-4">
      {isImage && (
        <div className="grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/12 bg-white/4">
          {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <Icon name="upload" className="text-white/30" />}
        </div>
      )}
      <div className="min-w-0 space-y-2">
        <input ref={input} type="file" accept={isImage ? 'image/png,image/jpeg,image/webp,image/gif' : undefined} className="sr-only" id={`f-${f.name}`}
               onChange={(e) => e.target.files[0] && onChange(e.target.files[0])} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => input.current.click()} className="rounded-full border border-white/20 px-4 py-1.5 text-sm text-white hover:bg-white/8">{value ? 'Replace' : 'Choose file'}</button>
          {value && <button type="button" onClick={() => onChange(null)} className="rounded-full px-3 py-1.5 text-sm text-brand-magenta hover:bg-brand-magenta/10">Remove</button>}
        </div>
        <p className="truncate text-xs text-white/40">{value instanceof File ? value.name : typeof value === 'string' ? value : isImage ? 'JPG, PNG or WebP. Converted to WebP automatically.' : 'No file chosen'}</p>
      </div>
    </div>
  )
}

export function FieldInput({ f, value, onChange, error }) {
  const common = { id: `f-${f.name}`, className: 'field', required: f.required }
  let control
  switch (f.type) {
    case 'textarea':
      control = <textarea {...common} rows={f.rows || 4} value={value} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} />
      break
    case 'select':
      control = <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>{f.allowBlank && <option value="">None</option>}{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      break
    case 'bool':
      control = (
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="sr-only peer" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span className="relative h-6 w-11 rounded-full bg-white/15 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-brand-cyan peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand-cyan" />
          <span className="text-sm text-white/70">{f.toggleLabel || (value ? 'On' : 'Off')}</span>
        </label>
      )
      break
    case 'image': case 'file':
      control = <ImageInput f={f} value={value} onChange={onChange} />
      break
    case 'datetime':
      control = <input {...common} type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} />
      break
    default:
      control = <input {...common} type={f.type === 'number' ? 'number' : f.type || 'text'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} maxLength={f.max} />
  }
  return (
    <div className={f.wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`f-${f.name}`} className="mb-1.5 block text-sm text-white/65">{f.label}</label>
      {control}
      {f.help && <p className="mt-1.5 text-xs text-white/40">{f.help}</p>}
      {error && <p className="mt-1.5 text-sm text-brand-magenta">{error}</p>}
    </div>
  )
}

export function FormGrid({ fields, values, setValue, errors = {} }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => <FieldInput key={f.name} f={f} value={values[f.name]} onChange={(v) => setValue(f.name, v)} error={errors[f.name]} />)}
    </div>
  )
}
