import { useEffect, useState } from 'react'
import { studio } from '../studioApi'
import { FormGrid, initialValues, toFormData } from '../forms'

const GROUPS = [
  ['Hero', [
    { name: 'hero_headline', label: 'Headline', wide: true, help: 'Write {rotating} where the animated words should appear.' },
    { name: 'hero_words', label: 'Animated words', type: 'textarea', rows: 5, help: 'One per line.' },
    { name: 'hero_subheadline', label: 'Intro paragraph', type: 'textarea', rows: 5 },
    { name: 'primary_cta_label', label: 'Main button text' }, { name: 'secondary_cta_label', label: 'Second button text' },
    { name: 'available_for_hire', label: 'Availability badge', type: 'bool', toggleLabel: 'Show "available" badge' },
    { name: 'availability_text', label: 'Badge text' },
  ]],
  ['About', [
    { name: 'about_headline', label: 'Headline', wide: true }, { name: 'years_experience', label: 'Years of experience', help: 'Shown across the site, for example 6+. Keep it consistent with your LinkedIn and CV.' },
    { name: 'about_body', label: 'Story', type: 'textarea', rows: 12, wide: true, help: 'Separate paragraphs with a blank line. {years} inserts the years above.' },
    { name: 'languages', label: 'Languages', type: 'textarea', rows: 5, help: 'One per line, for example: English: Native' },
    { name: 'profile_photo', label: 'Profile photo (round, hero)', type: 'image' }, { name: 'about_photo', label: 'About page photo (portrait)', type: 'image' },
  ]],
  ['Contact and links', [
    { name: 'contact_email', label: 'Email', type: 'email' }, { name: 'whatsapp_number', label: 'WhatsApp number', help: 'International format, digits only. Leave empty to hide it.' },
    { name: 'calendly_url', label: 'Booking link (Calendly or Cal.com)', type: 'url' }, { name: 'linkedin_url', label: 'LinkedIn', type: 'url' }, { name: 'github_url', label: 'GitHub', type: 'url' },
    { name: 'resume_file', label: 'CV (PDF)', type: 'file', help: 'Shows a download button on the About page.' },
  ]],
  ['Search and sharing', [
    { name: 'seo_title', label: 'Home page title', max: 70, wide: true }, { name: 'seo_description', label: 'Home page description', type: 'textarea', rows: 2, wide: true },
    { name: 'og_image', label: 'Social sharing image (1200 x 630)', type: 'image', wide: true }, { name: 'footer_tagline', label: 'Footer line', wide: true },
  ]],
  ['Navigation', [
    { name: 'show_products_nav', label: 'Products link', type: 'bool', toggleLabel: 'Show in menu' }, { name: 'show_blog_nav', label: 'Blog link', type: 'bool', toggleLabel: 'Show in menu' },
  ]],
]
const ALL = GROUPS.flatMap(([, f]) => f)

export default function SiteSettings() {
  const [values, setValues] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  useEffect(() => { studio.get('/api/studio/settings/').then((s) => setValues(initialValues(ALL, s))).catch((e) => setMsg({ err: e.message })) }, [])
  if (!values) return <div className="h-96 animate-pulse rounded-3xl bg-white/4" aria-busy="true" />
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null)
    try { const s = await studio.patch('/api/studio/settings/', toFormData(ALL, values)); setValues(initialValues(ALL, s)); setMsg({ ok: 'Saved. The live site updates within a minute.' }) }
    catch (err) { setMsg({ err: err.message }) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={save} className="space-y-6">
      {GROUPS.map(([title, fields]) => (
        <section key={title} className="glass-deep rounded-3xl p-6 sm:p-8">
          <h2 className="mb-6 font-display text-xl tracking-normal!">{title}</h2>
          <FormGrid fields={fields} values={values} setValue={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
        </section>
      ))}
      <div className="sticky bottom-4 z-10 flex items-center gap-4 rounded-full glass px-5 py-3">
        <p className="mr-auto text-sm" role="status">{msg?.ok && <span className="text-brand-cyan">{msg.ok}</span>}{msg?.err && <span className="text-brand-magenta">{msg.err}</span>}</p>
        <button disabled={busy} className="gradient-fill rounded-full px-6 py-2.5 text-sm font-semibold text-black disabled:opacity-50">{busy ? 'Saving' : 'Save changes'}</button>
      </div>
    </form>
  )
}
