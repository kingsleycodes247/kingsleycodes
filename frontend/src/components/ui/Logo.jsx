import { useId } from 'react'

// KC monogram: a K whose arm is a code chevron, beside an open C. Pure paths, so it needs no font.
export function LogoMark({ size = 36, className = '' }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="8" y1="8" x2="56" y2="56">
          <stop offset="0" stopColor="#76E6FC" />
          <stop offset="1" stopColor="#FC36BE" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="59" height="59" rx="17" fill="rgb(255 255 255 / 0.04)" stroke={`url(#${id})`} strokeWidth="2.5" />
      <g fill="none" stroke={`url(#${id})`} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 17v30" />
        <path d="M27 17L15.5 32 27 47" />
        <path d="M52.7 25.6A10.2 10.2 0 1 0 52.7 38.4" />
      </g>
    </svg>
  )
}

export default function Logo({ name = 'Kingsley Codes', className = '' }) {
  const [first, ...rest] = name.split(' ')
  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap ${className}`}>
      <LogoMark size={34} />
      <span className="font-display text-[1.05rem] font-bold tracking-tight text-white sm:text-[1.15rem]">
        {first}
        <span className="font-medium text-white/60">{rest.length ? ` ${rest.join(' ')}` : ''}</span>
      </span>
    </span>
  )
}