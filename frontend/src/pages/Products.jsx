import { useState } from 'react'
import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import { api } from '../lib/api'
import { trackEvent } from '../lib/analytics'
import { Button, Reveal, SpotlightCard } from '../components/ui/primitives'
import { CoverArt, Photo, StatusChip } from '../components/ui/Media'
import Icon from '../components/ui/Icon'
import { PageHeader } from './Projects'

function Waitlist({ product }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle')
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    setState('sending')
    try {
      await api.post('/api/waitlist/', { email, product: product.name })
      trackEvent('waitlist_join', product.slug)
      setState('done')
    } catch (err) {
      setMsg(err.data?.errors?.email?.[0] || err.message)
      setState('error')
    }
  }
  if (state === 'done') {
    return <p className="flex items-center gap-2 text-brand-cyan" role="status"><Icon name="check" strokeWidth={2.4} />You're on the list. I'll email you when it opens.</p>
  }
  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-3 sm:flex-row" noValidate>
      <label className="sr-only" htmlFor={`wl-${product.slug}`}>Email address</label>
      <input id={`wl-${product.slug}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="field" autoComplete="email" />
      <Button type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Joining' : 'Join the waitlist'}</Button>
      {state === 'error' && <p className="text-sm text-brand-magenta sm:basis-full" role="alert">{msg}</p>}
    </form>
  )
}

export default function Products() {
  const { products } = useSite()
  useSeo({ title: 'Products | Kingsley Codes', description: 'SaaS products and apps built by Kingsley Codes, including an inventory management platform in English and French.', path: '/products' })
  return (
    <>
      <PageHeader title="Products" intro="Software I'm building for myself, not for a client. Each one starts from a system that already runs a real business." />
      <div className="mx-auto max-w-6xl space-y-8 px-5 sm:px-8">
        {products.length === 0 && <p className="mt-10 text-white/60">The first product is in the workshop. Check back soon.</p>}
        {products.map((p) => (
          <Reveal key={p.id}>
            <SpotlightCard className="mt-8 grid gap-8 rounded-[2rem] p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <StatusChip status={p.status} label={p.status_label} />
                <h2 className="mt-5 text-4xl sm:text-5xl">{p.name}</h2>
                <p className="mt-4 text-xl text-white/80">{p.tagline}</p>
                <p className="mt-4 max-w-[58ch] text-white/62">{p.description}</p>
                {p.features.length > 0 && (
                  <ul className="mt-6 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                    {p.features.map((f) => <li key={f} className="flex gap-2.5 text-[0.95rem] text-white/75"><Icon name="check" size={17} className="mt-1 text-brand-cyan" strokeWidth={2.2} />{f}</li>)}
                  </ul>
                )}
                <div className="mt-8">
                  {p.status === 'live' && p.url ? (
                    <Button href={p.url} external icon="external" onClick={() => trackEvent('product_click', p.slug)}>Open {p.name}</Button>
                  ) : p.waitlist_enabled ? <Waitlist product={p} /> : null}
                </div>
              </div>
              <div className="relative min-h-[16rem] overflow-hidden rounded-3xl border border-white/10">
                <Photo src={p.cover_image} alt={`${p.name} preview`} width={800} height={600} className="absolute inset-0 h-full w-full object-cover"
                  fallback={<CoverArt title={p.name} className="absolute inset-0 h-full w-full" />} />
              </div>
            </SpotlightCard>
          </Reveal>
        ))}
        <Reveal>
          <div className="glass-deep rounded-[2rem] p-8 text-center sm:p-10">
            <h2 className="text-2xl sm:text-3xl">Want a product like this built for your business?</h2>
            <p className="mx-auto mt-3 max-w-[52ch] text-white/60">The same engineering goes into client work. Tell me what you need.</p>
            <Button to="/contact" variant="glass" className="mt-6">Talk to me about your project</Button>
          </div>
        </Reveal>
      </div>
    </>
  )
}
