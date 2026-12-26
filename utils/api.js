// Browser-side fetch for our own API. The session is an HttpOnly cookie, which
// same-origin requests carry by themselves.
//
// The app uses trailingSlash: true, so /api/x 308-redirects to /api/x/. Some
// mobile browsers drop the POST body across that redirect, so we request the
// trailing-slash URL directly.
export function apiFetch(url, options) {
  const [path, query] = url.split('?')
  const p = path.endsWith('/') ? path : `${path}/`
  return fetch(query ? `${p}?${query}` : p, options)
}

export const postJson = (url, body) => apiFetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
