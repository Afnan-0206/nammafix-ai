const base = ['127.0.0.1:4178', '127.0.0.1:4189'].includes(location.host)
  ? ''
  : import.meta.env.VITE_API_BASE_URL || ''
const csrf = () =>
  document.cookie
    .split('; ')
    .find((part) => part.startsWith('nf_csrf='))
    ?.split('=')
    .slice(1)
    .join('=')
export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (!(options.body instanceof FormData) && options.body != null)
    headers.set('Content-Type', 'application/json')
  const method = (options.method || 'GET').toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = csrf()
    if (token) headers.set('X-CSRF-Token', decodeURIComponent(token))
  }
  let response = await fetch(`${base}/api${path}`, { ...options, method, headers, credentials: 'include' })
  if (response.status === 401 && !path.startsWith('/auth/')) {
    const token = csrf()
    const refreshed = await fetch(`${base}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: token ? { 'X-CSRF-Token': decodeURIComponent(token) } : {},
    })
    if (refreshed.ok) {
      const currentCsrf = csrf()
      if (currentCsrf) headers.set('X-CSRF-Token', decodeURIComponent(currentCsrf))
      response = await fetch(`${base}/api${path}`, { ...options, method, headers, credentials: 'include' })
    }
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok)
    throw new Error(
      data.message ||
        (response.status >= 500
          ? 'Service unavailable. Check the local server and try again.'
          : 'Could not complete the request.'),
    )
  if (!('data' in data)) throw new Error('Service unavailable. Please reconnect and try again.')
  return data.data
}
export const issueForm = (form, imageFile) => {
  const data = new FormData()
  for (const key of ['title', 'description', 'category', 'location', 'ward', 'zone'])
    if (form[key]) data.append(key, form[key])
  if (form.latitude != null) data.append('latitude', form.latitude)
  if (form.longitude != null) data.append('longitude', form.longitude)
  if (imageFile) data.append('images', imageFile)
  return data
}
