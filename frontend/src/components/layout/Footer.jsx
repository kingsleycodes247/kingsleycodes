import { Link } from 'react-router-dom'
import { useSite } from '../../lib/site'
import { trackEvent } from '../../lib/analytics'
import Logo from '../ui/Logo'
import Icon from '../ui/Icon'
import { Button } from '../ui/primitives'

export default function Footer() {
  const { settings } = useSite()
  const year = new Date().getFullYear()
  const social = [
    settings.github_url && { href: settings.github_url, icon: 'github', label: 'GitHub' },
    settings.linkedin_url && { href: settings.linkedin_url, icon: 'linkedin', label: 'LinkedIn' },
    { href: `mailto:${settings.contact_email}`, icon: 'mail', label: 'Email' },
  ].filter(Boolean)

  return (
    <footer className="relative mt-24 border-t border-white/10 bg-black/40">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="glass edge rounded-[2rem] p-8 sm:p-12">
          <div className="grid items-end gap-8 md:grid-cols-[1.6fr_1fr]">
            <div>
              <h2 className="text-4xl sm:text-5xl">Have something to build or fix?</h2>
              <p className="mt-4 max-w-[52ch] text-white/70">
                Send a short brief. You'll hear back within 24 hours with questions or a call invite.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Button to="/contact">{settings.primary_cta_label}</Button>
              {settings.calendly_url && (
                <Button href={settings.calendly_url} external variant="glass" icon="calendar" onClick={() => trackEvent('calendar_click', 'footer')}>
                  Book a call
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo name={settings.site_name} />
            <p className="mt-4 max-w-[34ch] text-sm text-white/55">{settings.footer_tagline}</p>
            <div className="mt-5 flex gap-2">
              {social.map((s) => (
                <a key={s.label} href={s.href} aria-label={s.label} target={s.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                   onClick={() => trackEvent('social_click', s.label)}
                   className="grid h-10 w-10 place-items-center rounded-full glass text-white/75 transition-colors hover:text-brand-cyan">
                  <Icon name={s.icon} size={18} />
                </a>
              ))}
            </div>
          </div>
          <FooterCol title="Work" links={[['/projects', 'Projects'], ['/#services', 'Services'], ['/products', 'Products']]} />
          <FooterCol title="Learn" links={[['/blog', 'Blog'], ['/about', 'About'], ['/#faq', 'FAQ']]} />
          <FooterCol title="Contact" links={[['/contact', 'Start a project'], ['/privacy', 'Privacy policy']]}
                     extra={<a className="text-white/60 hover:text-white" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>} />
        </div>

        <p className="mt-14 text-sm text-white/40">
          © {year} {settings.owner_name}. Built with Django and React. Analytics on this site are cookie-free.
        </p>
      </div>
    </footer>
  )
}

function FooterCol({ title, links, extra }) {
  return (
    <div>
      <p className="font-display text-base font-semibold text-white">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[0.95rem]">
        {links.map(([to, label]) => (
          <li key={to}><Link className="text-white/60 transition-colors hover:text-white" to={to}>{label}</Link></li>
        ))}
        {extra && <li>{extra}</li>}
      </ul>
    </div>
  )
}
