async function parse(res) {
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(data?.detail || 'Something went wrong. Please try again.')
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  get: (url) => fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' }).then(parse),
  post: (url, body) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    }).then(parse),
}

// Django inlines the home payload and the current detail page into the HTML, so first paint needs no API call.
let boot = null
try {
  const el = document.getElementById('__BOOT__')
  if (el) boot = JSON.parse(el.textContent)
} catch {
  boot = null
}
export const getBoot = () => boot

let detailUsed = false
export function takeDetail(type, slug) {
  if (detailUsed || !boot?.detail || boot.detail.type !== type || boot.detail.slug !== slug) return null
  detailUsed = true
  return boot.detail.data
}
