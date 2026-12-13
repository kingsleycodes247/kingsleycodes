import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSite } from '../../lib/site'
import { finePointer, gsap, prefersReducedMotion, scrollToTarget } from '../../lib/motion'
import { trackEvent } from '../../lib/analytics'
import { Button, Magnet } from '../ui/primitives'
import { LogoMark } from '../ui/Logo'
import { Photo } from '../ui/Media'
import Icon from '../ui/Icon'

const CODE = [
  ['fun', ' charge(', 'wallet', ': Wallet) {'],
  ['  val tx = ', 'ledger', '.begin()'],
  ['  tx.', 'verify', '(wallet.signature)'],
  ['  return tx.', 'commit', '()'],
  ['}'],
]

export default function Hero() {
  const { settings, stats } = useSite()
  const root = useRef(null)
  const stage = useRef(null)
  const words = settings.hero_words?.length ? settings.hero_words : ['fintech platforms']
  const [before, after] = (settings.hero_headline || 'I build {rotating} that scale.').split('{rotating}')
  const hasRotation = settings.hero_headline?.includes('{rotating}')

  // intro sequence, rotating words, and the scroll-scrubbed 3D stack
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      tl.from('.h-line', { yPercent: 110, duration: 1.1, stagger: 0.12 })
        .from('.h-fade', { opacity: 0, y: 18, duration: 0.8, stagger: 0.1 }, '-=0.7')
        .from('.layer', { opacity: 0, y: 60, z: -120, rotateX: 12, duration: 1.3, stagger: 0.14 }, 0.2)

      if (hasRotation && words.length > 1) {
        const items = gsap.utils.toArray('.rot-word')
        gsap.set(items.slice(1), { yPercent: 110, opacity: 0 })
        let i = 0
        const cycle = () => {
          const out = items[i]
          i = (i + 1) % items.length
          const inn = items[i]
          gsap.timeline()
            .to(out, { yPercent: -110, opacity: 0, duration: 0.6, ease: 'power3.in' })
            .fromTo(inn, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'power3.out' }, '-=0.1')
        }
        gsap.delayedCall(2.4, function loop() { cycle(); gsap.delayedCall(2.6, loop) })
      }

      gsap.to(stage.current, {
        rotateY: -18, rotateX: 8, y: -40, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
      gsap.to('.layer-a', { z: 20, y: -30, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 } })
      gsap.to('.layer-b', { z: 150, x: 30, y: -60, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 } })
      gsap.to('.layer-c', { z: 210, x: -20, y: -90, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 } })
    }, root)
    return () => ctx.revert()
  }, [hasRotation, words.length])

  // pointer tilt (desktop only)
  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return
    const el = root.current
    const rx = gsap.quickTo('.tilt', 'rotationX', { duration: 0.9, ease: 'power3.out' })
    const ry = gsap.quickTo('.tilt', 'rotationY', { duration: 0.9, ease: 'power3.out' })
    const move = (e) => {
      const r = el.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 14)
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10)
    }
    el.addEventListener('pointermove', move)
    return () => el.removeEventListener('pointermove', move)
  }, [])

  return (
    <section ref={root} className="relative isolate overflow-hidden pb-16 pt-32 sm:pt-40 lg:pb-28">
      <div className="grid-lines pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.08fr_0.92fr]">
        <div>
          {settings.available_for_hire && (
            <p className="h-fade glass inline-flex items-center gap-2.5 rounded-full py-1.5 pl-3 pr-4 text-sm text-white/85">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-brand-cyan" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-cyan" />
              </span>
              {settings.availability_text}
            </p>
          )}

          <h1 className="mt-7 text-[clamp(2.7rem,7.2vw,5.6rem)] font-extrabold leading-[0.98]">
            <span className="sr-only">
              {before}{words.join(', ')}{after}
            </span>
            <span aria-hidden="true" className="block">
              <span className="block overflow-hidden pb-[0.08em]"><span className="h-line block">{hasRotation ? before.trim() : settings.hero_headline}</span></span>
              {hasRotation && (
                <span className="relative block overflow-hidden pb-[0.12em]">
                  <span className="h-line relative block h-[1.08em]">
                    {words.map((w, i) => (
                      <span key={w} className="rot-word absolute left-0 top-0 whitespace-nowrap" style={i ? { opacity: 0 } : undefined}>{w}</span>
                    ))}
                  </span>
                  <span className="gradient-fill absolute bottom-0 left-0 h-[3px] w-24 rounded-full" />
                </span>
              )}
              {hasRotation && after.trim() && <span className="block overflow-hidden pb-[0.08em]"><span className="h-line block text-white/55">{after.trim()}</span></span>}
            </span>
          </h1>

          <p className="h-fade mt-8 max-w-[56ch] text-lg text-white/70 sm:text-xl">{settings.hero_subheadline}</p>

          <div className="h-fade mt-9 flex flex-wrap items-center gap-3">
            <Magnet><Button to="/contact" onClick={() => trackEvent('cta_click', 'hero-primary')}>{settings.primary_cta_label}</Button></Magnet>
            <Magnet strength={0.2}>
              <Button to="/projects" variant="glass" onClick={() => trackEvent('cta_click', 'hero-secondary')}>{settings.secondary_cta_label}</Button>
            </Magnet>
          </div>

          <dl className="h-fade mt-12 grid max-w-md grid-cols-3 gap-4 text-sm sm:gap-6">
            <div><dt className="text-white/50">Experience</dt><dd className="font-display text-xl font-bold text-white sm:text-2xl">{settings.years_experience} years</dd></div>
            <div><dt className="text-white/50">Projects</dt><dd className="font-display text-xl font-bold text-white sm:text-2xl">{stats.projects} shipped</dd></div>
            <div><dt className="text-white/50">Response</dt><dd className="font-display text-xl font-bold text-white sm:text-2xl">24 hours</dd></div>
          </dl>
        </div>

        {/* 3D glass stack */}
        <div className="stage relative mx-auto h-[26rem] w-full max-w-[34rem] sm:h-[31rem]" aria-hidden="true">
          <div className="stage-inner tilt absolute inset-0"><div ref={stage} className="stage-inner absolute inset-0">
            <div className="layer layer-a glass edge absolute inset-x-[4%] top-[8%] rounded-[2rem] p-6">
              <div className="flex items-center justify-between text-sm text-white/60">
                <span className="font-display text-base font-semibold text-white">Settlement ledger</span>
                <span className="rounded-full bg-white/8 px-2.5 py-1 text-xs">Today</span>
              </div>
              <ul className="mt-5 space-y-3 text-sm">
                {[['Wallet top-up', '+ 1,240.00', 'cyan'], ['POS sale #4821', '+ 86.50', 'cyan'], ['Supplier payout', '− 320.00', 'magenta'], ['Crypto to fiat', '+ 2,015.20', 'cyan']].map(([a, b, c]) => (
                  <li key={a} className="flex items-center justify-between border-b border-white/8 pb-3 last:border-0">
                    <span className="text-white/80">{a}</span>
                    <span className={`font-mono tabular-nums ${c === 'cyan' ? 'text-brand-cyan' : 'text-brand-magenta'}`}>{b}</span>
                  </li>
                ))}
              </ul>
              <svg viewBox="0 0 300 70" className="mt-4 w-full" preserveAspectRatio="none">
                <defs><linearGradient id="hg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#76E6FC" stopOpacity=".35" /><stop offset="1" stopColor="#76E6FC" stopOpacity="0" /></linearGradient></defs>
                <path d="M0 55 C30 50 40 20 70 28 S120 58 150 38 S210 6 240 22 S280 30 300 12 V70 H0Z" fill="url(#hg)" />
                <path d="M0 55 C30 50 40 20 70 28 S120 58 150 38 S210 6 240 22 S280 30 300 12" fill="none" stroke="#76E6FC" strokeWidth="2" />
              </svg>
            </div>

            <div className="layer layer-b glass absolute -left-[2%] bottom-[8%] w-[62%] rounded-2xl p-4 shadow-2xl">
              <pre className="overflow-hidden font-mono text-[11.5px] leading-[1.7] text-white/75">
                {CODE.map((row, i) => (
                  <div key={i}>
                    {row.map((t, j) => (
                      <span key={j} className={j === 1 && row.length > 2 ? 'text-brand-cyan' : j === 0 && i === 0 ? 'text-brand-magenta' : ''}>{t}</span>
                    ))}
                  </div>
                ))}
              </pre>
            </div>

            <div className="layer layer-c glass absolute -right-[1%] bottom-[4%] flex w-[52%] items-center gap-3 rounded-2xl p-4">
              <span className="gradient-fill grid h-10 w-10 shrink-0 place-items-center rounded-full text-black"><Icon name="check" size={20} strokeWidth={2.4} /></span>
              <div className="text-sm leading-snug"><p className="font-semibold text-white">Payment confirmed</p><p className="text-white/55">Wallet to POS terminal</p></div>
            </div>

            <div className="layer layer-c absolute -top-[2%] right-[2%] h-[4.6rem] w-[4.6rem] overflow-hidden rounded-full border border-white/20 bg-black/60 shadow-[0_0_60px_-10px_rgba(252,54,190,0.7)]">
              <Photo src={settings.profile_photo} alt="" width={74} height={74} priority className="h-full w-full object-cover"
                     fallback={<span className="grid h-full w-full place-items-center"><LogoMark size={46} /></span>} />
            </div>
          </div></div>
        </div>
      </div>

      <button type="button" onClick={() => scrollToTarget('#services')} className="h-fade absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-white/40 hover:text-white lg:block" aria-label="Scroll to services">
        <Icon name="chevron" size={26} />
      </button>
    </section>
  )
}