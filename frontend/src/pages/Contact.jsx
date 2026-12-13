import { useRef, useState } from 'react'
import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import { api } from '../lib/api'
import { trackEvent } from '../lib/analytics'
import { Button, Reveal } from '../components/ui/primitives'
import Icon from '../components/ui/Icon'
import { PageHeader } from './Projects'

const TYPES = [['fintech', 'Fintech or payments'], ['mobile', 'Android or mobile app'], ['web', 'Website or web app'], ['saas', 'SaaS product'], ['pos', 'POS or inventory system'], ['ai', 'AI agents or automation'], ['hire', 'Hire me full-time or on contract'], ['other', 'Something else']]
const BUDGETS = [['lt2k', 'Under $2k'], ['2k-5k', '$2k to $5k'], ['5k-15k', '$5k to $15k'], ['15k-50k', '$15k to $50k'], ['50k+', '$50k and above'], ['unsure', 'Not sure yet']]
const REGIONS = [['us', 'US or Canada'], ['eu', 'Europe or UK'], ['asia', 'Asia or Middle East'], ['africa', 'Africa'], ['other', 'Elsewhere']]

export default function Contact() {
  const { settings } = useSite()
  useSeo({ title: `Hire ${settings.owner_name}: start a project | ${settings.site_name}`, description: 'Tell me about your fintech, mobile, web or SaaS project. Replies within 24 hours.', path: '/contact' })
  const opened = useRef(Date.now())
  const [form, setForm] = useState({ name: '', email: '', company: '', project_type: '', budget: '', region: '', message: '', website: '' })
  const [state, setState] = useState('idle')
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setState('sending'); setErrors({}); setNotice('')
    try {
      await api.post('/api/contact/', { ...form, elapsed_ms: Date.now() - opened.current })
      trackEvent('contact_submit', form.project_type || 'general')
      setState('done')
    } catch (err) {
      setErrors(err.data?.errors || {})
      setNotice(err.data?.errors ? 'Please fix the highlighted fields.' : err.message)
      setState('error')
    }
  }
  const err = (k) => errors[k]?.[0]
  const wa = settings.whatsapp_number?.replace(/\D/g, '')

  return (
    <>
      <PageHeader title="Let's build it" intro="Tell me what you need. You'll get a real reply from me within 24 hours, with questions or a call invite." />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-10 sm:px-8 lg:grid-cols-[1.4fr_0.6fr]">
        <Reveal>
          {state === 'done' ? (
            <div className="glass edge rounded-[2rem] p-10 text-center" role="status">
              <span className="gradient-fill mx-auto grid h-16 w-16 place-items-center rounded-full text-black"><Icon name="check" size={30} strokeWidth={2.6} /></span>
              <h2 className="mt-6 text-3xl">Message sent</h2>
              <p className="mx-auto mt-3 max-w-[44ch] text-white/65">Thanks, {form.name.split(' ')[0]}. I'll reply to {form.email} within 24 hours. A confirmation is on its way to your inbox.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="glass edge space-y-5 rounded-[2rem] p-6 sm:p-10">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Your name" error={err('name')}><input className="field" required autoComplete="name" value={form.name} onChange={set('name')} /></Field>
                <Field label="Email" error={err('email')}><input className="field" type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></Field>
              </div>
              <Field label="Company (optional)"><input className="field" autoComplete="organization" value={form.company} onChange={set('company')} /></Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="What do you need?"><select className="field" value={form.project_type} onChange={set('project_type')}><option value="">Choose one</option>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
                <Field label="Budget"><select className="field" value={form.budget} onChange={set('budget')}><option value="">Choose a range</option>{BUDGETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm text-white/65">Where is your team based?</legend>
                <div className="flex flex-wrap gap-2">
                  {REGIONS.map(([v, l]) => (
                    <label key={v} className={`cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-cyan ${form.region === v ? 'gradient-fill border-transparent font-semibold text-black' : 'border-white/15 text-white/70 hover:text-white'}`}>
                      <input type="radio" name="region" value={v} checked={form.region === v} onChange={set('region')} className="sr-only" />{l}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Tell me about the project" error={err('message')}><textarea className="field min-h-40" required value={form.message} onChange={set('message')} placeholder="What are you building, who is it for, and when do you need it?" /></Field>
              <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label></div>
              {notice && <p className="text-sm text-brand-magenta" role="alert">{notice}</p>}
              <Button type="submit" disabled={state === 'sending'} className="w-full sm:w-auto">{state === 'sending' ? 'Sending' : 'Send message'}</Button>
            </form>
          )}
        </Reveal>

        <Reveal delay={120} className="space-y-4">
          <div className="glass-deep rounded-3xl p-6">
            <h2 className="text-xl">Prefer to reach out directly?</h2>
            <ul className="mt-5 space-y-3 text-[0.95rem]">
              <li><a className="flex items-center gap-3 text-white/80 hover:text-brand-cyan" href={`mailto:${settings.contact_email}`} onClick={() => trackEvent('email_click')}><Icon name="mail" size={18} />{settings.contact_email}</a></li>
              {wa && <li><a className="flex items-center gap-3 text-white/80 hover:text-brand-cyan" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('whatsapp_click')}><Icon name="message" size={18} />Message on WhatsApp</a></li>}
              {settings.calendly_url && <li><a className="flex items-center gap-3 text-white/80 hover:text-brand-cyan" href={settings.calendly_url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('calendar_click')}><Icon name="calendar" size={18} />Book a call</a></li>}
              {settings.linkedin_url && <li><a className="flex items-center gap-3 text-white/80 hover:text-brand-cyan" href={settings.linkedin_url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('social_click', 'LinkedIn')}><Icon name="linkedin" size={18} />LinkedIn</a></li>}
            </ul>
          </div>
          <div className="glass-deep rounded-3xl p-6 text-sm text-white/65">
            <p className="font-display text-lg text-white">What happens next</p>
            <p className="mt-3">I read your message, reply with questions or a call invite, then send a scoped proposal. NDAs are fine.</p>
          </div>
        </Reveal>
      </div>
    </>
  )
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm text-white/65">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-brand-magenta" role="alert">{error}</span>}
    </label>
  )
}
