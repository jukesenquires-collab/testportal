import { getS } from './state.js'

export const API = { on: false }
const base = () => (typeof window !== 'undefined' && window.PUTNEY_API) || ''

export function apiCall(method, path, body) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 9000)
  const headers = { 'Content-Type': 'application/json' }
  const S = getS()
  if (S.session) headers.Authorization = `Bearer ${S.session}`
  return fetch(base() + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store',
  }).then(async (r) => {
    clearTimeout(t)
    const j = await r.json().catch(() => ({}))
    j._status = r.status
    return j
  })
}

export function pingApi() {
  const ctl = new AbortController()
  setTimeout(() => ctl.abort(), 2500)
  return fetch(base() + '/api/ping', { cache: 'no-store', signal: ctl.signal })
    .then((r) => r.json())
    .then((j) => { API.on = !!(j && j.ok && j.service === 'putney-rpc') })
    .catch(() => { API.on = false })
}
