import { useSeo } from '../lib/seo'
import { Button } from '../components/ui/primitives'

export default function NotFound() {
  useSeo({ title: 'Page not found | Kingsley Codes', noindex: true })
  return (
    <section className="mx-auto grid min-h-[80vh] max-w-3xl place-items-center px-5 text-center">
      <div>
        <p className="gradient-text font-display text-8xl font-extrabold">404</p>
        <h1 className="mt-4 text-4xl">This page doesn't exist.</h1>
        <p className="mt-3 text-white/60">The link may be old or mistyped. Try the home page or my projects.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Button to="/">Go home</Button><Button to="/projects" variant="glass">See projects</Button></div>
      </div>
    </section>
  )
}
