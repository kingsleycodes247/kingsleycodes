import { useSite } from '../lib/site'
import { useSeo } from '../lib/seo'
import Hero from '../components/home/Hero'
import { AboutSnapshot, FaqSection, FeaturedProjects, LatestPosts, Process, Services, Stack, Testimonials, TrustStrip } from '../components/home/Sections'

export default function Home() {
  const { settings } = useSite()
  useSeo({ title: settings.seo_title, description: settings.seo_description, path: '/' })
  return (
    <>
      <Hero />
      <TrustStrip />
      <Services />
      <FeaturedProjects />
      <Stack />
      <Process />
      <AboutSnapshot />
      <Testimonials />
      <LatestPosts />
      <FaqSection />
    </>
  )
}
