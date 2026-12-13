import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { finePointer, gsap, prefersReducedMotion, ScrollTrigger } from '../../lib/motion'
import Icon from './Icon'

/* ---------- Button ---------- */
const BTN = {
  primary: 'gradient-fill text-black font-semibold shadow-[0_10px_40px_-12px_rgba(252,54,190,0.65)] hover:shadow-[0_14px_50px_-10px_rgba(118,230,252,0.7)]',
  glass: 'glass text-white hover:bg-white/10',
  ghost: 'text-white/80 hover:text-white',
}
export function Button({ to, href, variant = 'primary', icon, className = '', children, external, ...rest }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[0.95rem] transition-[box-shadow,background-color,color,transform] duration-300 active:scale-[0.98] ${BTN[variant]} ${className}`
  const inner = (
    <>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </>
  )
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>
  if (href) {
    return (
      <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {inner}
      </a>
    )
  }
  return <button className={cls} {...rest}>{inner}</button>
}

/* ---------- Reveal on scroll (IntersectionObserver, no layout jank) ---------- */
export function useInView(options = { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }, once = true) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) return setSeen(true)
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setSeen(true)
        if (once) io.disconnect()
      }
    }, options)
    io.observe(el)
    return () => io.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, seen]
}

export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const [ref, seen] = useInView()
  return (
    <Tag ref={ref} className={`reveal ${seen ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  )
}

/* ---------- Blur-in headline (React Bits style) ---------- */
export function BlurText({ text, as: Tag = 'h2', className = '', step = 55 }) {
  const [ref, seen] = useInView({ threshold: 0.3 })
  const words = text.split(' ')
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span
          key={i} aria-hidden="true"
          className="inline-block will-change-[filter,transform,opacity]"
          style={{
            opacity: seen ? 1 : 0, filter: seen ? 'blur(0)' : 'blur(10px)',
            transform: seen ? 'none' : 'translateY(0.35em)',
            transition: `opacity .7s ease ${i * step}ms, filter .7s ease ${i * step}ms, transform .7s cubic-bezier(.22,1,.36,1) ${i * step}ms`,
          }}
        >
          {w}
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  )
}

/* ---------- Pointer spotlight card ---------- */
export function SpotlightCard({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  const move = (e) => {
    const r = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`)
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <Tag ref={ref} onPointerMove={move} className={`spot glass edge ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

/* ---------- Magnetic wrapper ---------- */
export function Magnet({ children, strength = 0.28, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !finePointer() || prefersReducedMotion()) return
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' })
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' })
    const move = (e) => {
      const r = el.getBoundingClientRect()
      x((e.clientX - (r.left + r.width / 2)) * strength)
      y((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const leave = () => { x(0); y(0) }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [strength])
  return <span ref={ref} className={`inline-block ${className}`}>{children}</span>
}

/* ---------- Count up ---------- */
export function CountUp({ value, className = '' }) {
  const str = String(value)
  const match = str.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/)
  const ref = useRef(null)
  useEffect(() => {
    if (!match || !ref.current || prefersReducedMotion()) return
    const target = parseFloat(match[2])
    const obj = { n: 0 }
    const el = ref.current
    const st = ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () =>
        gsap.to(obj, {
          n: target, duration: 1.6, ease: 'power3.out',
          onUpdate: () => (el.textContent = Math.round(obj.n)),
        }),
    })
    return () => st.kill()
  }, [str]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!match) return <span className={className}>{str}</span>
  return (
    <span className={className}>
      {match[1]}<span ref={ref}>{match[2]}</span>{match[3]}
    </span>
  )
}

/* ---------- Marquee ---------- */
export function Marquee({ children, className = '' }) {
  return (
    <div className={`marquee overflow-hidden ${className}`} aria-hidden="false">
      <div className="marquee-track">
        <div className="flex shrink-0 items-center gap-12 pr-12">{children}</div>
        <div className="flex shrink-0 items-center gap-12 pr-12" aria-hidden="true">{children}</div>
      </div>
    </div>
  )
}

/* ---------- Accordion ---------- */
export function Accordion({ items, onOpen }) {
  const [open, setOpen] = useState(0)
  return (
    <div className="divide-y divide-white/10 overflow-hidden rounded-3xl glass-deep">
      {items.map((it, i) => {
        const isOpen = open === i
        return (
          <div key={it.id ?? i}>
            <h3 className="text-base! font-medium! tracking-normal!">
              <button
                type="button" aria-expanded={isOpen} aria-controls={`faq-${i}`}
                onClick={() => { setOpen(isOpen ? -1 : i); if (!isOpen) onOpen?.(it) }}
                className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left font-display text-lg text-white transition-colors hover:bg-white/[0.03]"
              >
                {it.question}
                <Icon name="chevron" className={`transition-transform duration-300 ${isOpen ? 'rotate-180 text-brand-cyan' : 'text-white/50'}`} />
              </button>
            </h3>
            <div id={`faq-${i}`} role="region" className={`grid transition-[grid-template-rows] duration-500 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="overflow-hidden">
                <p className="max-w-[62ch] px-6 pb-6 text-white/70">{it.answer}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
