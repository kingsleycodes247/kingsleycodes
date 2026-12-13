import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import { api } from '../lib/api'
import { formatDate, useRecord } from '../lib/hooks'
import { Button, Reveal } from '../components/ui/primitives'
import { Photo } from '../components/ui/Media'
import { LogoMark } from '../components/ui/Logo'
import Icon from '../components/ui/Icon'
import { PostCard } from '../components/home/Sections'
import { PageHeader } from './Projects'
import NotFound from './NotFound'

export default function Blog() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const page = Number(params.get('page') || 1)
  const [q, setQ] = useState(params.get('q') || '')
  const [data, setData] = useState(null)
  const [cats, setCats] = useState([])
  useSeo({ title: 'Blog: fintech, Android and web engineering | Kingsley Codes', description: 'Practical articles on fintech, Android, Django, SaaS and shipping software for remote teams.', path: '/blog' })

  useEffect(() => { api.get('/api/blog/categories/').then(setCats).catch(() => {}) }, [])
  useEffect(() => {
    const qs = new URLSearchParams({ page })
    if (category) qs.set('category', category)
    if (params.get('q')) qs.set('q', params.get('q'))
    let live = true
    api.get(`/api/blog/posts/?${qs}`).then((d) => live && setData(d)).catch(() => live && setData({ results: [], pages: 1, count: 0 }))
    return () => { live = false }
  }, [category, page, params])

  const set = (patch) => { const n = new URLSearchParams(params); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); if (!('page' in patch)) n.delete('page'); setParams(n) }
  return (
    <>
      <PageHeader title="Blog" intro="Practical notes on fintech, Android, Django and shipping software for remote teams." />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2">
            {[{ slug: '', name: 'All' }, ...cats].map((c) => (
              <button key={c.slug} onClick={() => set({ category: c.slug })} aria-pressed={category === c.slug}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${category === c.slug ? 'gradient-fill border-transparent font-semibold text-black' : 'border-white/15 text-white/70 hover:text-white'}`}>{c.name}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); set({ q }) }} className="relative ml-auto w-full sm:w-64" role="search">
            <Icon name="search" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
            <label className="sr-only" htmlFor="blog-search">Search articles</label>
            <input id="blog-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles" className="field rounded-full! py-2.5! pl-10!" />
          </form>
        </div>
        {!data && <div className="h-64" aria-busy="true" />}
        {data && data.results.length === 0 && (
          <p className="mt-16 max-w-md text-white/60">No articles match yet. New posts are on the way, or try a different search.</p>
        )}
        {data && data.results.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.results.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 80}><PostCard post={p} /></Reveal>)}
          </div>
        )}
        {data && data.pages > 1 && (
          <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
            <Button variant="glass" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>Previous</Button>
            <span className="text-sm text-white/55">Page {data.page} of {data.pages}</span>
            <Button variant="glass" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Next</Button>
          </nav>
        )}
      </div>
    </>
  )
}

export function BlogPost({ slug }) {
  const { settings } = useSite()
  const { data: post, loading, error } = useRecord('post', slug, `/api/blog/posts/${slug}/`)
  useSeo({ title: post ? (post.meta_title || `${post.title} | Kingsley Codes`) : undefined, description: post?.meta_description || post?.excerpt, image: post?.cover_image, path: `/blog/${slug}` })
  if (loading) return <div className="h-screen" aria-busy="true" />
  if (error || !post) return <NotFound />
  const url = `${location.origin}/blog/${post.slug}`
  const share = [['linkedin', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, 'Share on LinkedIn'], ['mail', `mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(url)}`, 'Share by email']]
  return (
    <article className="mx-auto max-w-5xl px-5 pb-10 pt-36 sm:px-8 sm:pt-44">
      <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white"><Icon name="arrow" size={16} className="rotate-180" />All articles</Link>
      <p className="mt-6 text-sm text-white/55">{post.category?.name ? `${post.category.name}, ` : ''}{formatDate(post.published_at)}, {post.reading_time} min read</p>
      <h1 className="mt-3 max-w-4xl text-4xl font-extrabold sm:text-6xl">{post.title}</h1>
      {post.excerpt && <p className="mt-5 max-w-[60ch] text-xl text-white/65">{post.excerpt}</p>}
      <div className="glass mt-10 aspect-[16/8] overflow-hidden rounded-[2rem]">
        <Photo src={post.cover_image} alt="" width={1200} height={600} priority className="h-full w-full object-cover"
          fallback={<div className="grid h-full place-items-center bg-gradient-to-br from-brand-cyan/15 via-black to-brand-magenta/15"><LogoMark size={96} /></div>} />
      </div>
      <div className="mx-auto mt-12 lg:ml-0">
        <div className="prose-kc" dangerouslySetInnerHTML={{ __html: post.content_html }} />
        <div className="mt-12 flex items-center gap-3 border-t border-white/10 pt-6">
          <span className="text-sm text-white/50">Share</span>
          {share.map(([icon, href, label]) => <a key={icon} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full glass text-white/75 hover:text-brand-cyan"><Icon name={icon} size={18} /></a>)}
        </div>
      </div>
      <div className="glass edge mt-16 rounded-[2rem] p-8 sm:p-10">
        <h2 className="text-3xl">Working on something similar?</h2>
        <p className="mt-3 max-w-[54ch] text-white/65">I'm {settings.availability_text.toLowerCase()}. Send a short brief and I'll reply within 24 hours.</p>
        <Button to="/contact" className="mt-6">{settings.primary_cta_label}</Button>
      </div>
      {post.related?.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-3xl">Keep reading</h2>
          <div className="grid gap-6 md:grid-cols-3">{post.related.map((p) => <PostCard key={p.id} post={p} />)}</div>
        </section>
      )}
    </article>
  )
}
