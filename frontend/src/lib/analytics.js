// Cookie-less, first-party analytics. Nothing is stored in the browser and the server never keeps IP addresses.
const ENDPOINT = '/api/analytics/collect/'
let pageId = null
let firstView = true
let activeMs = 0
let lastTick = 0
let pingTimer = null

const blocked = () =>
  navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true

function send(payload, beacon = false) {
  const body = JSON.stringify(payload)
  if (beacon && navigator.sendBeacon) {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))
    return Promise.resolve(null)
  }
  return fetch(ENDPOINT, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin',
  }).then((r) => (r.status === 200 ? r.json() : null)).catch(() => null)
}

function tick() {
  const now = performance.now()
  if (lastTick && document.visibilityState === 'visible') activeMs += now - lastTick
  lastTick = document.visibilityState === 'visible' ? now : 0
}

function flush(beacon = true) {
  tick()
  if (pageId) send({ type: 'ping', id: pageId, ms: Math.round(activeMs) }, beacon)
}

export function trackPageview(path) {
  if (blocked() || path.startsWith('/studio')) return
  if (pageId) flush()
  pageId = null
  activeMs = 0
  lastTick = performance.now()
  const q = new URLSearchParams(location.search)
  send({
    type: 'pageview', path, referrer: firstView ? document.referrer : '',
    utm_source: firstView ? q.get('utm_source') || '' : '', utm_campaign: firstView ? q.get('utm_campaign') || '' : '',
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone, w: window.innerWidth,
  }).then((r) => { if (r?.id) pageId = r.id })
  firstView = false
  clearInterval(pingTimer)
  pingTimer = setInterval(() => document.visibilityState === 'visible' && flush(false), 30000)
}

export function trackEvent(name, label = '') {
  if (blocked()) return
  send({ type: 'event', name, label, path: location.pathname }, true)
}

let listening = false
export function startEngagementTracking() {
  if (listening) return
  listening = true
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? flush() : (lastTick = performance.now())))
  window.addEventListener('pagehide', () => flush())
}

export function startWebVitals() {
  if (blocked()) return
  const run = () =>
    import('web-vitals').then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
      const report = (m) => send({ type: 'vital', name: m.name, value: m.value, rating: m.rating, path: location.pathname }, true)
      onCLS(report); onFCP(report); onINP(report); onLCP(report); onTTFB(report)
    })
  ;('requestIdleCallback' in window ? window.requestIdleCallback : (fn) => setTimeout(fn, 2500))(run)
}
