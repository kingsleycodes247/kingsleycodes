import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import { useRecord } from '../lib/hooks'
import { trackEvent } from '../lib/analytics'
import { Button, Reveal, SpotlightCard } from '../components/ui/primitives'
import { CoverArt, Photo, StatusChip } from '../components/ui/Media'
import Icon from '../components/ui/Icon'
import ProjectCard from '../components/home/ProjectCard'
import NotFound from './NotFound'

export function PageHeader({ title, intro, children }) {
  return (
    <header className="mx-auto max-w-6xl px-5 pb-6 pt-36 sm:px-8 sm:pt-44">
      <h1 className="max-w-4xl text-5xl font-extrabold sm:text-6xl lg:text-7xl">{title}</h1>
      {intro && <p className="mt-6 max-w-[58ch] text-xl text-white/65">{intro}</p>}
      {children}
    </header>
  )
}

const FILTERS = [['all', 'All'], ['webapp', 'Web apps and SaaS'], ['fintech', 'Fintech and blockchain'], ['mobile', 'Mobile'], ['website', 'Websites']]

export default function Projects() {
  const { projects } = useSite()
  const [filter, setFilter] = useState('all')
  useSeo({ title: 'Projects and case studies | Kingsley Codes', description: 'Fintech wallets, POS systems, inventory platforms and business websites built by Kingsley Ofoma.', path: '/projects' })
  const list = projects.filter((p) => filter === 'all' || p.category === filter)
  const present = FILTERS.filter(([k]) => k === 'all' || projects.some((p) => p.category === k))
  return (
    <>
      <PageHeader title="Projects and case studies" intro="Production systems and websites I've designed, built and deployed. Private systems are described by the problem they solve and what changed." />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter projects">
          {present.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${filter === k ? 'gradient-fill border-transparent font-semibold text-black' : 'border-white/15 text-white/70 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 80}><ProjectCard p={p} /></Reveal>)}
        </div>
      </div>
    </>
  )
}

export function ProjectDetail({ slug }) {
  const { data: p, loading, error } = useRecord('project', slug, `/api/projects/${slug}/`)
  useSeo({ title: p ? `${p.title} | Kingsley Codes` : undefined, description: p?.summary || p?.tagline, image: p?.cover_image, path: `/projects/${slug}` })
  if (loading) return <div className="h-screen" aria-busy="true" />
  if (error || !p) return <NotFound />
  const canVisit = p.live_url && p.status === 'live'
  return (
    <article className="mx-auto max-w-5xl px-5 pb-10 pt-36 sm:px-8 sm:pt-44">
      <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white"><Icon name="arrow" size={16} className="rotate-180" />All projects</Link>
      <div className="mt-6 flex flex-wrap items-center gap-3"><StatusChip status={p.status} label={p.status_label} /><span className="text-sm text-white/50">{p.category_label}</span></div>
      <h1 className="mt-4 text-5xl font-extrabold sm:text-6xl">{p.title}</h1>
      <p className="mt-5 max-w-[60ch] text-xl text-white/70">{p.tagline}</p>
      {canVisit && (
        <div className="mt-8"><Button href={p.live_url} external icon="external" onClick={() => trackEvent('project_click', p.slug)}>Visit live site</Button></div>
      )}
      {p.status === 'private' && <p className="mt-6 text-sm text-white/50">This is a private business system, so there is no public demo. Ask me for a walkthrough.</p>}
      {p.status === 'in_progress' && <p className="mt-6 text-sm text-white/50">This project is still being built or launched.</p>}

      <div className="glass edge mt-12 aspect-[16/9] overflow-hidden rounded-[2rem]">
        <Photo src={p.cover_image} alt={`${p.title} screenshot`} width={1200} height={675} priority className="h-full w-full object-cover"
          fallback={<CoverArt title={p.title} url={p.live_url} className="h-full w-full" />} />
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_16rem]">
        <div className="prose-kc">
          {p.summary && <p className="text-xl text-white/85">{p.summary}</p>}
          {p.challenge && <><h2>The challenge</h2><p>{p.challenge}</p></>}
          {p.solution && <><h2>What I built</h2><p>{p.solution}</p></>}
          {p.results.length > 0 && <><h2>Results</h2><ul>{p.results.map((r) => <li key={r}>{r}</li>)}</ul></>}
        </div>
        <aside className="glass h-fit rounded-3xl p-6 text-sm">
          <dl className="space-y-5">
            {p.role && <div><dt className="text-white/45">My role</dt><dd className="text-white">{p.role}</dd></div>}
            {p.client && <div><dt className="text-white/45">Client</dt><dd className="text-white">{p.client}</dd></div>}
            {p.year && <div><dt className="text-white/45">Year</dt><dd className="text-white">{p.year}</dd></div>}
            {p.tech.length > 0 && <div><dt className="text-white/45">Built with</dt><dd className="mt-2 flex flex-wrap gap-2">{p.tech.map((t) => <span key={t} className="rounded-full border border-white/12 px-2.5 py-1 text-xs text-white/75">{t}</span>)}</dd></div>}
          </dl>
        </aside>
      </div>

      <SpotlightCard className="mt-20 rounded-[2rem] p-8 text-center sm:p-12">
        <h2 className="text-3xl sm:text-4xl">Need something similar?</h2>
        <p className="mx-auto mt-3 max-w-[50ch] text-white/65">Tell me what you're building. I reply within 24 hours.</p>
        <Button to="/contact" className="mt-7">Start a project</Button>
      </SpotlightCard>
    </article>
  )
}
