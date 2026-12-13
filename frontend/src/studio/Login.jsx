import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { LogoMark } from '../components/ui/Logo'
import Icon from '../components/ui/Icon'
import { auth } from './studioApi'

export default function Login({ onSuccess }) {
  const card = useRef(null)
  const root = useRef(null)
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(card.current, { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 1, ease: 'power4.out', clearProps: 'all' })
      gsap.fromTo('.lg-item', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, delay: 0.3, ease: 'power3.out', clearProps: 'all' })
    }, root)
    return () => ctx.revert()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    // read the fields from the form itself so browser autofill and password managers work
    const f = new FormData(e.currentTarget)
    const u = String(f.get('username') || user).trim(), pw = String(f.get('password') || pass)
    if (!u || !pw) { setError('Enter your username and password.'); return }
    setBusy(true); setError('')
    try {
      await auth.login(u, pw)
      const ok = await onSuccess()
      if (!ok) {
        setError('Signed in, but the browser did not keep the session. Locally, set DEBUG=True in backend/.env and restart the server.')
        setBusy(false)
      }
    } catch (err) {
      setError(err.message)
      setShake((n) => n + 1)
      setBusy(false)
    }
  }

  return (
    <div ref={root} className="studio-bg relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div className="login-floor" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,transparent_30%,#000_85%)]" aria-hidden="true" />
      <div ref={card} key={shake} className={`login-card glass edge relative z-10 w-full max-w-md rounded-[2rem] p-8 sm:p-10 ${shake ? 'shake' : ''}`}>
        <div className="lg-item flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <h1 className="font-display text-2xl font-bold leading-none text-white">Studio</h1>
            <p className="mt-1 text-sm text-white/50">Restricted access</p>
          </div>
        </div>
        <p className="lg-item mt-6 text-white/65">Sign in with your superuser account to manage content and view analytics.</p>

        <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
          <label className="lg-item block">
            <span className="mb-1.5 block text-sm text-white/60">Username</span>
            <span className="relative block">
              <Icon name="users" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
              <input name="username" className="field pl-11!" autoComplete="username" autoFocus required value={user} onChange={(e) => setUser(e.target.value)} />
            </span>
          </label>
          <label className="lg-item block">
            <span className="mb-1.5 block text-sm text-white/60">Password</span>
            <span className="relative block">
              <Icon name="lock" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
              <input name="password" className="field pl-11! pr-12!" type={show ? 'text' : 'password'} autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-white/45 hover:text-white">
                <Icon name="eye" size={18} />
              </button>
            </span>
          </label>
          {error && <p className="text-sm text-brand-magenta" role="alert">{error}</p>}
          <button type="submit" disabled={busy}
            className="gradient-fill relative block w-full overflow-hidden rounded-full py-3.5 text-center font-semibold text-black disabled:opacity-60">
            {busy ? 'Checking access' : 'Sign in'}
            {busy && <span className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-black/50" />}
          </button>
        </form>
        <p className="lg-item mt-6 text-center text-xs text-white/35">Only existing superusers can sign in. Attempts are rate limited.</p>
      </div>
    </div>
  )
}