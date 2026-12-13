import { Component, useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './studio.css'
import { LogoMark } from '../components/ui/Logo'
import Icon from '../components/ui/Icon'
import { useSeo } from '../lib/seo'
import { auth, studio } from './studioApi'
import Login from './Login'
import Overview from './pages/Overview'
import Leads from './pages/Leads'
import { PostEditor, PostList } from './pages/Posts'
import ResourceManager from './pages/Resources'
import SiteSettings from './pages/SiteSettings'

const NAV = [
  ['/studio', 'Overview', 'dashboard', true], ['/studio/leads', 'Enquiries', 'inbox'], ['/studio/posts', 'Blog', 'file'],
  ['/studio/projects', 'Projects', 'folder'], ['/studio/products', 'Products', 'box'], ['/studio/services', 'Services', 'layers'],
  ['/studio/faqs', 'FAQs', 'help'], ['/studio/testimonials', 'Testimonials', 'quote'], ['/studio/settings', 'Site content', 'settings'],
]
const TITLES = { '/studio': 'Overview', '/studio/leads': 'Enquiries', '/studio/posts': 'Blog', '/studio/projects': 'Projects', '/studio/products': 'Products', '/studio/services': 'Services', '/studio/faqs': 'FAQs', '/studio/testimonials': 'Testimonials', '/studio/settings': 'Site content' }

export default function StudioApp() {
  useSeo({ title: 'Studio', noindex: true })
  const [user, setUser] = useState(undefined) // undefined = checking
  useEffect(() => {
    auth.me().then((m) => setUser(m.authenticated ? m.username : null)).catch(() => setUser(null))
    const lost = () => setUser(null)
    window.addEventListener('studio:logout', lost)
    return () => window.removeEventListener('studio:logout', lost)
  }, [])

  if (user === undefined) return <div className="studio-bg grid min-h-screen place-items-center"><span className="h-3 w-3 animate-ping rounded-full bg-brand-cyan" aria-label="Loading" /></div>
  if (!user) {
    const onSuccess = () => auth.me().then((m) => { if (m.authenticated) setUser(m.username); return !!m.authenticated }).catch(() => false)
    return <Login onSuccess={onSuccess} />
  }
  return <Boundary><Shell user={user} onLogout={() => setUser(null)} /></Boundary>
}

class Boundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="studio-bg grid min-h-screen place-items-center px-4">
        <div className="glass edge max-w-xl rounded-3xl p-8">
          <h1 className="font-display text-2xl text-white">Studio hit an error</h1>
          <p className="mt-3 break-words text-brand-magenta">{String(this.state.error?.message || this.state.error)}</p>
          <button onClick={() => location.reload()} className="gradient-fill mt-6 rounded-full px-6 py-3 font-semibold text-black">Reload</button>
        </div>
      </div>
    )
  }
}

function Shell({ user, onLogout }) {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [summary, setSummary] = useState(null)
  const refresh = useCallback(() => studio.get('/api/studio/summary/').then(setSummary).catch(() => {}), [])
  useEffect(() => { refresh() }, [refresh, pathname])
  useEffect(() => setOpen(false), [pathname])

  const title = TITLES[pathname] || (pathname.startsWith('/studio/posts') ? 'Blog' : 'Studio')
  const logout = async () => { try { await auth.logout() } catch { /* session already gone */ } onLogout(); nav('/studio') }
  const badge = (to) => (to === '/studio/leads' && summary?.new_leads ? summary.new_leads : to === '/studio/posts' && summary?.draft_posts ? `${summary.draft_posts} draft` : null)

  return (
    <div className="studio-bg relative min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-white/10 bg-black/90 p-5 backdrop-blur-xl transition-transform duration-300 lg:sticky lg:top-0 lg:z-10 lg:h-screen lg:w-auto lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <Link to="/" className="flex items-center gap-3 px-2 py-2"><LogoMark size={34} /><span className="font-display text-lg font-bold text-white">Studio</span></Link>
        <nav aria-label="Studio" className="mt-8 space-y-1">
          {NAV.map(([to, label, icon, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[0.95rem] transition-colors ${isActive ? 'glass edge text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
              <Icon name={icon} size={19} />{label}
              {badge(to) && <span className="gradient-fill ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold text-black">{badge(to)}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="absolute inset-x-5 bottom-5 space-y-2 text-sm">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-white/60 hover:bg-white/5 hover:text-white"><Icon name="external" size={18} />View site</a>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-white/60 hover:bg-white/5 hover:text-brand-magenta"><Icon name="logout" size={18} />Sign out ({user})</button>
        </div>
      </aside>
      {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-black/70 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="relative z-10 min-w-0">
        <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-white/10 bg-black/70 px-5 py-4 backdrop-blur-xl sm:px-8">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full glass lg:hidden" aria-label="Open menu"><Icon name="menu" /></button>
          <h1 className="font-display text-2xl font-bold">{title}</h1>
        </header>
        <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <Routes>
            <Route index element={<Overview />} />
            <Route path="leads" element={<Leads onChange={refresh} />} />
            <Route path="posts" element={<PostList onChange={refresh} />} />
            <Route path="posts/:id" element={<PostEditor onChange={refresh} />} />
            {['projects', 'products', 'services', 'faqs', 'testimonials'].map((k) => <Route key={k} path={k} element={<ResourceManager kind={k} onChange={refresh} />} />)}
            <Route path="settings" element={<SiteSettings />} />
            <Route path="*" element={<Navigate to="/studio" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
