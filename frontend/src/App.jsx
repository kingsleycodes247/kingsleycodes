import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { SiteProvider } from './lib/site'
import { startEngagementTracking, startWebVitals, trackPageview } from './lib/analytics'
import PublicLayout from './components/layout/PublicLayout'
import Home from './pages/Home'

const Projects = lazy(() => import('./pages/Projects'))
const ProjectDetail = lazy(() => import('./pages/Projects').then((m) => ({ default: m.ProjectDetail })))
const Products = lazy(() => import('./pages/Products'))
const Blog = lazy(() => import('./pages/Blog'))
const BlogPost = lazy(() => import('./pages/Blog').then((m) => ({ default: m.BlogPost })))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Privacy = lazy(() => import('./pages/Privacy'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Studio = lazy(() => import('./studio/StudioApp'))

const withSlug = (Cmp) => function Routed() {
  const { slug } = useParams()
  return <Cmp key={slug} slug={slug} />
}
const ProjectRoute = withSlug(ProjectDetail)
const PostRoute = withSlug(BlogPost)

function Tracker() {
  const { pathname } = useLocation()
  useEffect(() => { trackPageview(pathname) }, [pathname])
  useEffect(() => { startEngagementTracking(); startWebVitals() }, [])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <SiteProvider>
        <Tracker />
        <Suspense fallback={<div className="min-h-screen bg-black" aria-busy="true" />}>
          <Routes>
            <Route path="/studio/*" element={<Studio />} />
            <Route element={<PublicLayout />}>
              <Route index element={<Home />} />
              <Route path="projects" element={<Projects />} />
              <Route path="projects/:slug" element={<ProjectRoute />} />
              <Route path="products" element={<Products />} />
              <Route path="blog" element={<Blog />} />
              <Route path="blog/:slug" element={<PostRoute />} />
              <Route path="about" element={<About />} />
              <Route path="contact" element={<Contact />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </SiteProvider>
    </BrowserRouter>
  )
}
