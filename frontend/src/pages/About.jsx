import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import { trackEvent } from '../lib/analytics'
import { Button, Reveal } from '../components/ui/primitives'
import { Photo } from '../components/ui/Media'
import { LogoMark } from '../components/ui/Logo'
import { PageHeader } from './Projects'
import { WorldClocks } from '../components/home/Sections'

// Sourced from the CV. Edit freely: this is the only place this list lives.
const EXPERIENCE = [
  ['Lead Software Engineer', 'Abram Associates Ltd, remote', 'April 2023 to present', 'Lead Android development in Java and Kotlin with Spring Boot backends. Contributed to Akpa Wallet, a fintech platform for crypto and fiat, and built blockchain wallet integrations.'],
  ['AI trainer and data annotation specialist', 'Freelance, multiple platforms', '2026 to present', 'Evaluate and rank model outputs, review code and logic, and do multilingual voice data work in English, French and Igbo.'],
  ['Software engineer and technical lead', 'Posh Lounge', 'February to May 2026', 'Designed and deployed a multi-role POS and order management system used in live operations, with hardware integration, real-time sync and inventory dashboards.'],
  ['Web developer', 'Alpha & Omega Trading Sarl, remote', 'October 2024 to present', 'Manage web infrastructure, built Django inventory platforms with automated receipts and stock tracking, and streamlined CI/CD.'],
  ['Freelance full-stack developer', 'Independent client projects, under NDA', '2020 to present', 'Websites, web apps and business systems with Node.js, Django, Angular, React and Tailwind CSS, from requirements to deployment and support.'],
  ['Software developer', 'Global Logistics Center', 'November 2022 to March 2023', 'Built desktop software in Python and Java and mentored junior developers.'],
  ['Web developer', 'NIIT, Lagos', 'February 2021 to August 2022', 'Responsive Django and React applications, frontend performance and automation tools.'],
  ['Web developer and IT consultant', 'Franchise Conseils Trading', 'March 2020 to January 2021', 'Inventory and e-commerce platforms, database performance and backend scalability.'],
]
const SKILLS = [
  ['Mobile', 'Kotlin, Java, Android SDK, REST integration, payments and POS hardware'],
  ['Backend', 'Django, Spring Boot, Node.js, REST APIs, authentication, real-time systems'],
  ['Web', 'React, JavaScript, Tailwind CSS, Angular, PostgreSQL, MongoDB'],
  ['Blockchain', 'Solana, SPL tokens, wallet systems, secure transaction flows'],
  ['AI', 'LLM agents, prompt engineering, model evaluation, annotation'],
  ['DevOps', 'Docker, CI/CD, Git, Linux, deployment and monitoring'],
]

export default function About() {
  const { settings } = useSite()
  useSeo({ title: `About ${settings.owner_name} | ${settings.site_name}`, description: settings.seo_description, path: '/about' })
  const photo = settings.about_photo || settings.profile_photo
  return (
    <>
      <PageHeader title={settings.about_headline} intro={`${settings.owner_name}, ${settings.job_title}.`} />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mt-10 grid items-start gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <Reveal>
            <div className="glass edge aspect-[4/5] overflow-hidden rounded-[2rem]">
              <Photo src={photo} alt={settings.owner_name} width={640} height={800} priority className="h-full w-full object-cover"
                fallback={<div className="grid h-full place-items-center bg-[radial-gradient(circle_at_30%_20%,rgb(118_230_252/.25),transparent_55%),radial-gradient(circle_at_80%_90%,rgb(252_54_190/.25),transparent_55%)]"><LogoMark size={120} /></div>} />
            </div>
            {settings.resume_url && (
              <Button href={settings.resume_url} external icon="download" variant="glass" className="mt-5 w-full" onClick={() => trackEvent('resume_download')}>Download my CV</Button>
            )}
          </Reveal>
          <Reveal className="prose-kc">
            {settings.about_paragraphs.map((p) => <p key={p}>{p}</p>)}
          </Reveal>
        </div>

        <section className="mt-24" aria-labelledby="skills">
          <h2 id="skills" className="text-4xl">What I work with</h2>
          <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SKILLS.map(([k, v], i) => (
              <Reveal key={k} delay={i * 60}><div className="glass-deep h-full rounded-2xl p-6"><dt className="font-display text-xl font-semibold text-white">{k}</dt><dd className="mt-2 text-white/62">{v}</dd></div></Reveal>
            ))}
          </dl>
        </section>

        <section className="mt-24" aria-labelledby="exp">
          <h2 id="exp" className="text-4xl">Experience</h2>
          <ol className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {EXPERIENCE.map(([role, org, when, text]) => (
              <Reveal as="li" key={role + org} className="grid gap-2 py-7 md:grid-cols-[14rem_1fr] md:gap-10">
                <p className="text-sm text-white/50">{when}</p>
                <div><h3 className="text-xl">{role}</h3><p className="text-white/55">{org}</p><p className="mt-3 max-w-[62ch] text-white/72">{text}</p></div>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="mt-24 grid gap-12 md:grid-cols-2">
          <Reveal>
            <h2 className="text-3xl">Education and certifications</h2>
            <ul className="mt-6 space-y-3 text-white/75">
              <li>BSc Computer Science, Anambra State University, 2017 to 2021</li>
              <li>Bachelor of Computer Applications, Software Engineering, NIIT, 2019 to 2021</li>
              <li>LLM Agents and AI Agents Certification, Mercor, 2026</li>
              <li>Python Developer Certification, NIIT</li>
              <li>Java Developer Certification, Simplilearn</li>
              <li>Creative Designer, Canva</li>
            </ul>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="text-3xl">Time zones</h2>
            <p className="mb-5 mt-3 text-white/62">I plan overlap with your core hours.</p>
            <WorldClocks />
          </Reveal>
        </section>
        <div className="mt-20 text-center"><Button to="/contact">{settings.primary_cta_label}</Button></div>
      </div>
    </>
  )
}
