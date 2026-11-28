// Shared data with the bot. Only active when the bot's API answers /api/ping.
// Each data set is a "slice" with a revision number. We push our changes, and if
// someone else saved first (HTTP 409) we three-way merge theirs with ours.
import { apiCall, API } from './api.js'
import { getS, persistOnly, touch, setAfterSave } from './state.js'
import { relink } from './staff.js'

export const SLICES = ['cads', 'crimes', 'persons', 'vehicles', 'obs', 'channel', 'fleet', 'mail', 'events', 'disc', 'train', 'seq', 'csdir', 'dir', 'news', 'civlog', 'stafflog']
const STAFF_SLICES = ['dir', 'stafflog', 'civlog']

const st = { revs: {}, base: {}, denied: {}, timer: null, poll: null, busy: false, pulling: false, warned: false }
let onWarn = () => {}
export const setSyncWarn = (fn) => { onWarn = fn }

const jsn = (x) => JSON.stringify(x)

function mkey(x) {
  if (x && typeof x === 'object' && !Array.isArray(x)) {
    if (x.id !== undefined) return 'i' + x.id
    if (x.ref !== undefined) return 'r' + x.ref
    if (x.pid !== undefined) return 'p' + x.pid + (x.ts !== undefined ? '@' + x.ts : '')
    if (x.addr !== undefined) return 'a' + x.addr
    if (x.callsign !== undefined) return 'c' + x.callsign
  }
  return 'j' + jsn(x)
}

// Two people created a record with the same id/ref at the same moment: keep both.
function rekey(x, pool) {
  const c = JSON.parse(jsn(x))
  const used = {}
  let n = 0
  pool.forEach((o) => {
    if (o && typeof o === 'object') used[mkey(o)] = 1
    if (o && typeof o.id === 'number') n = Math.max(n, o.id)
  })
  if (typeof c.id === 'number') { c.id = n + 1; return c }
  if (typeof c.ref === 'string') {
    const m = /^(.*?)(\d+)$/.exec(c.ref)
    if (m) {
      const w = m[2].length
      let num = +m[2]
      do { num++; c.ref = m[1] + String(num).padStart(w, '0') } while (used['r' + c.ref])
    }
  }
  return c
}

// base = what we last saw on the server, mine = my current copy, theirs = the server's copy now.
export function mergeV(b, m, t) {
  const jb = jsn(b), jm = jsn(m), jt = jsn(t)
  if (jm === jb) return t
  if (jt === jb || jm === jt) return m
  if (Array.isArray(m) && Array.isArray(t)) {
    const ba = Array.isArray(b) ? b : []
    const bm = {}, mm = {}, tm = {}, out = []
    ba.forEach((x) => { bm[mkey(x)] = x })
    m.forEach((x) => { mm[mkey(x)] = x })
    t.forEach((x) => { tm[mkey(x)] = x })
    t.forEach((x) => {
      const k = mkey(x)
      if (k in bm && !(k in mm)) return // I deleted it
      out.push(k in bm && k in mm ? mergeV(bm[k], mm[k], x) : x)
    })
    m.forEach((x) => {
      const k = mkey(x)
      if (k in tm) {
        if (k in bm) return
        if (jsn(tm[k]) === jsn(x)) return
        out.push(rekey(x, t.concat(out)))
        return
      }
      if (k in bm && jsn(bm[k]) === jsn(x)) return // they deleted it, I did not change it
      out.push(x)
    })
    return out
  }
  if (m && t && typeof m === 'object' && typeof t === 'object' && !Array.isArray(m) && !Array.isArray(t)) {
    const o = {}, ks = {}
    const bo = b && typeof b === 'object' && !Array.isArray(b) ? b : {}
    Object.keys(m).concat(Object.keys(t)).forEach((k) => { ks[k] = 1 })
    Object.keys(ks).forEach((k) => {
      if (!(k in m)) { if (k in bo && jsn(bo[k]) === jsn(t[k])) return; o[k] = t[k]; return }
      if (!(k in t)) { if (k in bo && jsn(bo[k]) === jsn(m[k])) return; o[k] = m[k]; return }
      o[k] = mergeV(bo[k], m[k], t[k])
    })
    return o
  }
  if (typeof m === 'number' && typeof t === 'number') return Math.max(m, t)
  return m
}

function schedule() {
  const S = getS()
  if (!API.on || !S.session) return
  clearTimeout(st.timer)
  st.timer = setTimeout(push, 400)
}

function push() {
  const S = getS()
  if (!API.on || !S.session || st.busy) return
  const k = SLICES.find((x) => st.base[x] !== undefined && !st.denied[x] && jsn(S[x]) !== st.base[x])
  if (!k) return
  st.busy = true
  const sent = jsn(S[k])
  apiCall('POST', '/api/state', { key: k, base: st.revs[k] || 0, data: S[k] }).then((r) => {
    st.busy = false
    if (r.ok) { st.revs[k] = r.rev; st.base[k] = sent }
    else if (r._status === 409 && r.data !== undefined) {
      S[k] = mergeV(JSON.parse(st.base[k]), S[k], r.data)
      st.revs[k] = r.rev
      st.base[k] = jsn(r.data)
      persistOnly(); touch()
    } else if (r._status === 403) {
      st.denied[k] = true
      if (!STAFF_SLICES.includes(k) && !st.warned) { st.warned = true; onWarn('Some of your changes could not be saved: ' + (r.message || 'no permission') + '.') }
    } else if (r._status === 401) st.denied[k] = true
    push()
  }).catch(() => { st.busy = false; setTimeout(push, 5000) })
}

export function pull() {
  const S = getS()
  if (!API.on || !S.session || st.pulling) return
  st.pulling = true
  apiCall('GET', '/api/state?revs=' + encodeURIComponent(jsn(st.revs))).then((r) => {
    st.pulling = false
    if (r._status === 401) { S.acct = null; S.session = ''; relink(); persistOnly(); touch(); return }
    if (!r.state) return
    let changed = false
    Object.keys(r.state).forEach((k) => {
      if (!SLICES.includes(k)) return
      const e = r.state[k], th = e.data, loc = jsn(S[k])
      if (st.base[k] === undefined || st.denied[k] || loc === st.base[k]) S[k] = th
      else S[k] = mergeV(JSON.parse(st.base[k]), S[k], th)
      if (jsn(S[k]) !== loc) changed = true
      st.revs[k] = e.rev
      st.base[k] = jsn(th)
    })
    SLICES.forEach((k) => { if (st.base[k] === undefined && r.revs && !(k in r.revs)) st.base[k] = jsn(S[k]) })
    if (changed) { persistOnly(); touch() }
    push()
  }).catch(() => { st.pulling = false })
}

export function startSync() {
  const S = getS()
  if (!API.on || !S.session) return
  st.denied = {}; st.warned = false
  pull()
  if (!st.poll) st.poll = setInterval(() => { if (!document.hidden) pull() }, 4000)
}

export function syncPublicNews() {
  return apiCall('GET', '/api/public').then((j) => {
    if (j && Array.isArray(j.news) && j.news.length) { getS().news = j.news; touch() }
  }).catch(() => {})
}

setAfterSave(schedule)
