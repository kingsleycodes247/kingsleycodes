import { Link } from 'react-router-dom'
import { SpotlightCard } from '../ui/primitives'
import { CoverArt, Photo, StatusChip } from '../ui/Media'

export default function ProjectCard({ p, large = false }) {
  return (
    <SpotlightCard as="article" className={`group flex h-full flex-col overflow-hidden ${large ? 'rounded-[2rem]' : 'rounded-3xl'}`}>
      <Link to={`/projects/${p.slug}`} className="flex h-full flex-col" aria-label={`${p.title}: view case study`}>
        <div className={`relative overflow-hidden ${large ? 'aspect-[16/10]' : 'aspect-[16/9]'}`}>
          <Photo
            src={p.cover_image} alt={`${p.title} preview`} width={900} height={560}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            fallback={<CoverArt title={p.title} url={p.live_url} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />}
          />
          <StatusChip status={p.status} label={p.status_label} className="absolute left-4 top-4 bg-black/60 backdrop-blur" />
        </div>
        <div className={`flex flex-1 flex-col ${large ? 'p-8' : 'p-6'}`}>
          <h3 className={large ? 'text-3xl sm:text-4xl' : 'text-xl'}>{p.title}</h3>
          <p className="mt-3 text-white/65">{large ? p.summary || p.tagline : p.tagline}</p>
          {p.tech.length > 0 && (
            <ul className="mt-auto flex flex-wrap gap-2 pt-5">
              {p.tech.slice(0, large ? 6 : 4).map((t) => (
                <li key={t} className="rounded-full border border-white/12 px-2.5 py-1 text-xs text-white/65">{t}</li>
              ))}
            </ul>
          )}
        </div>
      </Link>
    </SpotlightCard>
  )
}
