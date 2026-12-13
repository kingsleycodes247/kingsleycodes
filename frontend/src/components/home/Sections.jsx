import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../../lib/site'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { Accordion, BlurText, Button, CountUp, Marquee, Reveal, SpotlightCard } from '../ui/primitives'
import { Photo } from '../ui/Media'
import { LogoMark } from '../ui/Logo'
import Icon from '../ui/Icon'
import ProjectCard from './ProjectCard'

export function Section({ id, title, intro, action, children, className = '' }) {
  return (
    <section id={id} className={`mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28 ${className}`}>
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <BlurText text={title} as="h2" className="text-4xl sm:text-5xl lg:text-[3.4rem]" />
          {intro && <Reveal as="p" delay={150} className="mt-5 max-w-[58ch] text-lg text-white/65">{intro}</Reveal>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/* ---------- clients strip ---------- */
export function TrustStrip() {
  const names = ['Abram Associates', 'Alpha & Omega Trading', 'HenZion Auto', 'Posh Lounge', 'Community of HaShem UK']
  return (
    <div className="border-y border-white/8 bg-white/[0.015] py-7">
      <p className="mx-auto mb-5 max-w-6xl px-5 text-sm text-white/45 sm:px-8">Systems and websites delivered for teams including</p>
      <Marquee>
        {names.map((n) => <span key={n} className="whitespace-nowrap font-display text-2xl font-semibold text-white/35">{n}</span>)}
      </Marquee>
    </div>
  )
}

/* ---------- services: interactive list + detail panel ---------- */
export function Services() {
  const { services } = useSite()
  const [active, setActive] = useState(0)
  const cur = services[active]
  if (!services.length) return null
  return (
    <Section id="services" title="What I can build for you" intro="Pick a service to see what's included. Each one comes with deployment and support, not just code.">
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <ul className="space-y-2" role="tablist" aria-label="Services">
          {services.map((s, i) => (
            <li key={s.id}>
              <button
                role="tab" aria-selected={i === active} onClick={() => setActive(i)} onMouseEnter={() => window.matchMedia('(hover:hover)').matches && setActive(i)}
                className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all duration-300 ${i === active ? 'glass edge border-transparent text-white' : 'border-white/8 text-white/60 hover:border-white/20 hover:text-white'}`}
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors ${i === active ? 'gradient-fill text-black' : 'bg-white/6 text-brand-cyan'}`}><Icon name={s.icon} /></span>
                <span className="font-display text-lg font-semibold">{s.title}</span>
              </button>
            </li>
          ))}
        </ul>
        <SpotlightCard key={cur.id} className="rounded-[2rem] p-8 sm:p-10" role="tabpanel">
          <div className="animate-[fade-in_0.5s_ease]">
            <h3 className="text-3xl">{cur.title}</h3>
            <p className="mt-4 text-lg text-white/70">{cur.description}</p>
            <ul className="mt-7 space-y-3">
              {cur.bullets.map((b) => (
                <li key={b} className="flex gap-3 text-white/80"><Icon name="check" size={18} className="mt-1 text-brand-cyan" strokeWidth={2.2} />{b}</li>
              ))}
            </ul>
            <Button to="/contact" className="mt-8" variant="glass">Discuss this service</Button>
          </div>
        </SpotlightCard>
      </div>
    </Section>
  )
}

/* ---------- featured projects ---------- */
export function FeaturedProjects() {
  const { projects } = useSite()
  const featured = projects.filter((p) => p.featured).slice(0, 4)
  const list = featured.length ? featured : projects.slice(0, 4)
  if (!list.length) return null
  const [first, ...rest] = list
  return (
    <Section id="work" title="Selected work" intro="Live business systems, fintech apps and company websites. Some are private, so I explain the problem and the result instead."
      action={<Button to="/projects" variant="glass">All projects</Button>}>
      <div className="grid gap-6 lg:grid-cols-3">
        <Reveal className="lg:col-span-2 lg:row-span-2"><ProjectCard p={first} large /></Reveal>
        {rest.slice(0, 3).map((p, i) => <Reveal key={p.id} delay={(i + 1) * 90}><ProjectCard p={p} /></Reveal>)}
      </div>
    </Section>
  )
}

/* ---------- process: a real sequence ---------- */
const STEPS = [
  ['Discover', 'We agree the problem, the users and what success looks like. You get questions, not a sales pitch.'],
  ['Scope', 'A written proposal with milestones, a timeline and a clear price model, before any build starts.'],
  ['Build', 'Weekly demos on a staging site. You see working software early and steer it as it grows.'],
  ['Launch', 'Deployment, monitoring, backups and handover, so launch day is calm.'],
  ['Support', 'Fixes, improvements and new features after release, from the engineer who knows the system.'],
]
export function Process() {
  const root = useRef(null)
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.line-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 70%', end: 'bottom 60%', scrub: 0.5 } })
    }, root)
    return () => ctx.revert()
  }, [])
  return (
    <Section id="process" title="How a project runs" intro="Five steps, the same every time, so you always know what happens next.">
      <ol ref={root} className="relative ml-3 max-w-3xl space-y-12 border-l border-white/10 pl-10">
        <span className="line-fill gradient-fill absolute -left-px top-0 h-full w-px origin-top" aria-hidden="true" />
        {STEPS.map(([t, d], i) => (
          <Reveal as="li" key={t} className="relative">
            <span className="glass absolute -left-[3.55rem] top-0 grid h-9 w-9 place-items-center rounded-full font-display text-sm font-bold text-white">{i + 1}</span>
            <h3 className="text-2xl">{t}</h3>
            <p className="mt-2 max-w-[52ch] text-white/65">{d}</p>
          </Reveal>
        ))}
      </ol>
    </Section>
  )
}

/* ---------- world clocks: shows overlap with the visitor's market ---------- */
const CLOCKS = [
  ['New York', 'America/New_York', 'US East'], ['San Francisco', 'America/Los_Angeles', 'US West'],
  ['London', 'Europe/London', 'UK'], ['Berlin', 'Europe/Berlin', 'EU'],
  ['Dubai', 'Asia/Dubai', 'Middle East'], ['Singapore', 'Asia/Singapore', 'Asia'],
]
function useNow() {
  const [now, setNow] = useState(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])
  return now
}
export function WorldClocks() {
  const now = useNow()
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {CLOCKS.map(([city, tz, region]) => {
        let time = '--:--', open = false
        if (now) {
          time = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(now)
          const h = Number(time.slice(0, 2))
          open = h >= 8 && h < 19
        }
        return (
          <div key={city} className="glass-deep rounded-2xl p-4">
            <p className="flex items-center gap-2 text-sm text-white/55">
              <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-brand-cyan' : 'bg-white/25'}`} />{region}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">{time}</p>
            <p className="text-xs text-white/45">{city}{open ? ', working hours' : ''}</p>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- about snapshot ---------- */
export function AboutSnapshot() {
  const { settings } = useSite()
  const photo = settings.about_photo || settings.profile_photo
  return (
    <Section id="about" title={settings.about_headline}>
      <div className="grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal className="mx-auto w-full max-w-sm">
          <div className="glass edge relative aspect-[4/5] overflow-hidden rounded-[2rem]">
            <Photo src={photo} alt={`${settings.owner_name}, ${settings.job_title}`} width={640} height={800} className="h-full w-full object-cover"
              fallback={<div className="grid h-full place-items-center bg-[radial-gradient(circle_at_30%_20%,rgb(118_230_252/.25),transparent_55%),radial-gradient(circle_at_80%_90%,rgb(252_54_190/.25),transparent_55%)]"><LogoMark size={120} /></div>} />
          </div>
        </Reveal>
        <div>
          <Reveal className="space-y-5 text-lg text-white/72">
            {settings.about_paragraphs.slice(0, 2).map((p) => <p key={p} className="max-w-[62ch]">{p}</p>)}
          </Reveal>
          <Reveal delay={100}>
            <ul className="mt-6 flex flex-wrap gap-2">
              {settings.languages.map((l) => <li key={l} className="rounded-full border border-white/12 px-3 py-1 text-sm text-white/70">{l.replace(':', ', ')}</li>)}
            </ul>
            <Button to="/about" variant="glass" className="mt-8">Read my story</Button>
          </Reveal>
          <Reveal delay={150} className="mt-12">
            <h3 className="text-2xl">Working hours that fit your team</h3>
            <p className="mb-5 mt-2 max-w-[56ch] text-white/60">I work remotely and plan overlap with your core hours, whether you're in New York, London, Dubai or Singapore.</p>
            <WorldClocks />
          </Reveal>
        </div>
      </div>
    </Section>
  )
}

/* ---------- stack ---------- */
const STACK = ['Kotlin', 'Java', 'Android SDK', 'Django', 'Spring Boot', 'Node.js', 'React', 'Tailwind CSS', 'PostgreSQL', 'Docker', 'CI/CD', 'Solana', 'REST APIs', 'LLM agents']
export function Stack() {
  return (
    <div className="py-6">
      <Marquee>
        {STACK.map((s) => <span key={s} className="glass whitespace-nowrap rounded-full px-5 py-2.5 font-display text-lg text-white/80">{s}</span>)}
      </Marquee>
    </div>
  )
}

/* ---------- testimonials (hidden until you add some) ---------- */
export function Testimonials() {
  const { testimonials } = useSite()
  if (!testimonials.length) return null
  return (
    <Section title="What clients say">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t, i) => (
          <Reveal key={t.id} delay={i * 80}>
            <figure className="glass edge h-full rounded-3xl p-7">
              <blockquote className="text-lg text-white/85">{t.quote}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <Photo src={t.avatar} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover"
                  fallback={<span className="gradient-fill grid h-11 w-11 place-items-center rounded-full font-bold text-black">{t.name[0]}</span>} />
                <span className="text-sm"><strong className="block text-white">{t.name}</strong>{[t.role, t.company].filter(Boolean).join(' at ')}</span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

/* ---------- latest posts ---------- */
export function PostCard({ post }) {
  return (
    <SpotlightCard as="article" className="group h-full overflow-hidden rounded-3xl">
      <Link to={`/blog/${post.slug}`} className="flex h-full flex-col">
        <div className="aspect-[16/9] overflow-hidden bg-gradient-to-br from-brand-cyan/20 via-black to-brand-magenta/20">
          <Photo src={post.cover_image} alt="" width={800} height={450} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            fallback={<div className="grid h-full place-items-center"><LogoMark size={64} /></div>} />
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className="text-sm text-white/50">
            {post.category?.name ? `${post.category.name}, ` : ''}{post.reading_time} min read
          </p>
          <h3 className="mt-2 text-xl">{post.title}</h3>
          <p className="mt-3 text-white/60">{post.excerpt}</p>
        </div>
      </Link>
    </SpotlightCard>
  )
}
export function LatestPosts() {
  const { latest_posts: posts, settings } = useSite()
  if (!posts.length || !settings.show_blog_nav) return null
  return (
    <Section title="Notes from the build" intro="Practical writing on fintech, Android and shipping software for remote teams."
      action={<Button to="/blog" variant="glass">All articles</Button>}>
      <div className="grid gap-6 md:grid-cols-3">
        {posts.map((p, i) => <Reveal key={p.id} delay={i * 90}><PostCard post={p} /></Reveal>)}
      </div>
    </Section>
  )
}

/* ---------- faq ---------- */
export function FaqSection() {
  const { faqs } = useSite()
  if (!faqs.length) return null
  return (
    <Section id="faq" title="Questions before we start" className="max-w-4xl">
      <Reveal><Accordion items={faqs} /></Reveal>
    </Section>
  )
}

export { CountUp }
