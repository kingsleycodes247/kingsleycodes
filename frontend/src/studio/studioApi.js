const csrf = () => {
  const m = document.cookie.split('; ').find((r) => r.startsWith('csrftoken='))
  return m ? decodeURIComponent(m.split('=')[1]) : ''
}

function messageFrom(data, fallback) {
  if (!data) return fallback
  if (data.detail) return data.detail
  const parts = Object.entries(data).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? v.join(' ') : v}`)
  return parts.length ? parts.join('. ') : fallback
}

async function req(method, url, body) {
  const headers = { Accept: 'application/json' }
  let payload
  if (body instanceof FormData) payload = body
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
  if (method !== 'GET') headers['X-CSRFToken'] = csrf()
  const res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) window.dispatchEvent(new Event('studio:logout'))
    const err = new Error(messageFrom(data, 'The request failed. Please try again.'))
    err.status = res.status
    throw err
  }
  return data
}

export const studio = {
  get: (u) => req('GET', u),
  post: (u, b) => req('POST', u, b),
  patch: (u, b) => req('PATCH', u, b),
  del: (u) => req('DELETE', u),
}

export const auth = {
  me: () => fetch('/api/auth/me/', { credentials: 'same-origin' }).then((r) => r.json()),
  login: (username, password) => req('POST', '/api/auth/login/', { username, password }),
  logout: () => req('POST', '/api/auth/logout/'),
}
