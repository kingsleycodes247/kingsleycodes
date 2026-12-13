import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { finePointer, getLenis, gsap, prefersReducedMotion, scrollToTarget, startSmoothScroll, stopSmoothScroll } from '../../lib/motion'
import Navbar from './Navbar'
import Footer from './Footer'

function ScrollProgress() {
  const bar = useRef(null)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const tween = gsap.fromTo(bar.current, { scaleX: 0 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
    })
    return () => { tween.scrollTrigger?.kill(); tween.kill() }
  }, [])
  return <div ref={bar} className="gradient-fill fixed inset-x-0 top-0 z-[70] h-[2px] origin-left" aria-hidden="true" />
}

function CursorGlow() {
  const el = useRef(null)
  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return
    const x = gsap.quickTo(el.current, 'x', { duration: 0.6, ease: 'power3.out' })
    const y = gsap.quickTo(el.current, 'y', { duration: 0.6, ease: 'power3.out' })
    const move = (e) => { x(e.clientX); y(e.clientY); el.current.style.opacity = 1 }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return (
    <div ref={el} aria-hidden="true" style={{ opacity: 0 }}
         className="pointer-events-none fixed left-0 top-0 z-[1] -ml-48 -mt-48 hidden h-96 w-96 rounded-full bg-[radial-gradient(circle,rgb(118_230_252/0.10),transparent_65%)] md:block" />
  )
}

export default function PublicLayout() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    startSmoothScroll()
    return stopSmoothScroll
  }, [])

  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => scrollToTarget(hash), 120)
      return () => clearTimeout(t)
    }
    const l = getLenis()
    l ? l.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="noise relative">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <div className="aurora" />
      <CursorGlow />
      <ScrollProgress />
      <Navbar />
      <main id="main"><Outlet /></main>
      <Footer />
    </div>
  )
}
