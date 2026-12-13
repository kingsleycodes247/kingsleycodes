import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import { PageHeader } from './Projects'

export default function Privacy() {
  const { settings } = useSite()
  useSeo({ title: `Privacy policy | ${settings.site_name}`, description: 'How this website handles analytics and your data.', path: '/privacy' })
  return (
    <>
      <PageHeader title="Privacy policy" intro="Short and plain: this site collects as little as possible." />
      <div className="prose-kc mx-auto max-w-6xl px-5 pt-8 sm:px-8">
        <h2>Analytics</h2>
        <p>This site measures visits with its own cookie-free analytics. It stores the page you viewed, your referrer, device type, browser, your time zone, and how long the page stayed open. It does not set cookies, does not store your IP address, and does not follow you across sites or days. Visits are grouped using a one-way hash that changes every day. If your browser sends Do Not Track or Global Privacy Control, nothing is recorded.</p>
        <h2>Contact form</h2>
        <p>When you send a message, I store the details you enter (name, email, company, project information) so I can reply. I use them only to answer you and to follow up on that enquiry. Ask me at <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a> and I'll delete them.</p>
        <h2>Waitlists</h2>
        <p>If you join a product waitlist, I store your email to tell you when the product opens.</p>
        <h2>Third parties</h2>
        <p>Fonts and scripts are served from this website. Links to other sites (LinkedIn, GitHub, client websites) are governed by their own policies.</p>
        <h2>Contact</h2>
        <p>Questions about your data: <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>.</p>
      </div>
    </>
  )
}
