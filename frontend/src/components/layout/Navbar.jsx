import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useSite } from '../../lib/site'
import { getLenis } from '../../lib/motion'
import Logo from '../ui/Logo'
import Icon from '../ui/Icon'
import { Button } from '../ui/primitives'

export default function Navbar() {
  const { settings } = useSite()
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const [hidden, setHidden] = useState(false)
  const last = useRef(0)
  const { pathname } = useLocation()

  const links = [
    { to: '/#services', label: 'Services', match: false },
    { to: '/projects', label: 'Projects' },
    settings.show_products_nav && { to: '/products', label: 'Products', badge: 'New' },
    settings.show_blog_nav && { to: '/blog', label: 'Blog' },
    { to: '/about', label: 'About' },
  ].filter(Boolean)

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const y = window.scrollY
        setSolid(y > 24)
        setHidden(y > last.current && y > 480 && !open)
        last.current = y
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [open])

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const l = getLenis()
    if (open) { l?.stop(); document.body.style.overflow = 'hidden' }
    else { l?.start(); document.body.style.overflow = '' }
    return () => { document.body.style.overflow = ''; l?.start() }
  }, [open])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 px-3 pt-2.5 transition-transform duration-500 sm:px-6 ${hidden ? '-translate-y-[130%]' : ''}`}>
      <nav
        aria-label="Main"
        className={`mx-auto flex max-w-6xl items-center justify-between rounded-full py-1.5 pl-4 pr-1.5 transition-all duration-500 sm:px-6 sm:py-2.5 ${solid || open ? 'glass-deep bg-black/50' : 'border border-transparent'}`}
      >
        <Link to="/" aria-label={`${settings.site_name} home`}>
          <Logo name={settings.site_name} />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to} end={l.to === '/'}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[0.92rem] transition-colors hover:text-white ${isActive && l.match !== false ? 'text-white' : 'text-white/65'}`
                }
              >
                {l.label}
                {l.badge && <span className="gradient-fill rounded-full px-1.5 py-px text-[10px] font-bold leading-4 text-black">{l.badge}</span>}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <div className="hidden md:block"><Button to="/contact" className="px-5! py-2.5!">{settings.primary_cta_label}</Button></div>
          <button
            type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full glass text-white md:hidden"
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </nav>

      <div
        className={`fixed inset-0 -z-10 bg-black/90 backdrop-blur-xl transition-opacity duration-500 md:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        aria-hidden={!open}
      >
        <ul className="flex h-full flex-col justify-center gap-2 px-8">
          {[...links, { to: '/contact', label: settings.primary_cta_label }].map((l, i) => (
            <li
              key={l.to}
              style={{ transitionDelay: open ? `${120 + i * 55}ms` : '0ms' }}
              className={`transition-all duration-500 ${open ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}
            >
              <Link to={l.to} className="block py-2 font-display text-4xl font-bold text-white">{l.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}