// People, staff roles, MDT profiles and login. All of it works on the shared store.
import { OWNER_PID, OWNER_USER, STAFF_ROLES, STAFF_LVL, CIVOPS, MAILDOM } from './constants.js'
import { getS, save } from './state.js'
import { apiCall, API } from './api.js'
import { startSync } from './sync.js'

export const uBy = (pid) => getS().dir.find((u) => u.pid === pid)
export const acct = () => { const S = getS(); return S.acct ? uBy(S.acct) : null }
export const nick = (u) => `${u.pid} - ${u.username}`
export const sLvl = (u) => (u ? STAFF_LVL[u.staff] || 0 : 0)
export const civName = (l) => (l ? `CivOps ${l}` : 'No CivOps rank')

export function civRoleIds(from, to) {
  const ids = []
  if (to > from) for (let l = from + 1; l <= to; l++) ids.push(l)
  else for (let l = from; l > to; l--) ids.push(l)
  return ids.map((x) => CIVOPS.find((c) => c.lvl === x))
}

export function slog(text) {
  const S = getS(), a = acct()
  S.stafflog.push({ ts: Date.now(), by: a ? nick(a) : 'System', text })
  if (S.stafflog.length > 300) S.stafflog.shift()
}

export const canCiv = (a, u) => sLvl(a) >= 3 && (a.staff === 'Owner' || (a.pid !== u.pid && sLvl(u) < sLvl(a)))
export const canStaff = (a, u) => sLvl(a) >= 4 && u.pid !== a.pid && u.staff !== 'Owner' && (a.staff === 'Owner' || sLvl(u) < sLvl(a))
export const givable = (a) => STAFF_ROLES.filter((r) => r !== 'Owner' && (a.staff === 'Owner' || STAFF_LVL[r] < sLvl(a)))

export function ensureOwner() {
  const S = getS(), o = uBy(OWNER_PID)
  if (!o) S.dir.unshift({ pid: OWNER_PID, username: OWNER_USER, staff: 'Owner', civops: 3, added: Date.now(), by: 'System' })
  else { o.staff = 'Owner'; o.username = OWNER_USER }
}

export const blankMe = () => ({ name: '', callsign: '', status: 'ON PATROL', cad: null, vehicle: null, division: '', booked: false })

export function relink() {
  const S = getS(), a = S.acct && S.prof[S.acct]
  if (a && a.access === 'approved' && a.user && a.me) { S.user = a.user; S.me = a.me; S.bcu = 'SW' }
  else { S.user = null; S.me = blankMe() }
}

export function initProfile(pid, username, email) {
  const S = getS()
  const pr = (S.prof[pid] = S.prof[pid] || { access: 'approved' })
  const collar = pid.slice(-4)
  pr.access = 'approved'
  pr.user = { username, email: email || pr.email || '', collar, created: Date.now() }
  pr.me = pr.me || blankMe()
  pr.me.name = `${username} [${collar}]`
  if (!S.mail.addresses.some((x) => x.addr === `${pid}@${MAILDOM}`)) {
    S.mail.addresses = [{ addr: `${pid}@${MAILDOM}`, label: 'Personal', primary: true }]
  }
}

export function applyServer(pid, p) {
  const S = getS(), u = uBy(pid)
  if (!u || !p) return
  if (typeof p.civops === 'number') u.civops = p.civops
  if (p.admin && sLvl(u) < 3 && pid !== OWNER_PID) u.staff = 'Administration Team'
  const pr = (S.prof[pid] = S.prof[pid] || { access: 'none' })
  pr.access = p.mdt || 'none'
  if (p.email) pr.email = p.email
  if (pr.access === 'approved' && !pr.user) initProfile(pid, u.username, pr.email)
}

export const accessOf = (pid) => (getS().prof[pid] || {}).access || 'none'
export const accessLabel = (pid) => ({ approved: 'Approved', pending: 'Waiting for an admin', denied: 'Declined', none: 'Not requested' }[accessOf(pid)] || accessOf(pid))

export function syncMe() {
  const S = getS()
  if (!API.on || !S.acct || !S.session) return Promise.resolve()
  return apiCall('GET', '/api/me').then((j) => {
    if (j._status === 401) { S.acct = null; S.session = ''; relink(); save(); return }
    if (j.pid) applyServer(S.acct, j)
    relink(); save()
  }).catch(() => {})
}

export function completeLogin(pid, username, p, token) {
  const S = getS()
  let u = uBy(pid)
  if (!u) { u = { pid, username, staff: '', civops: 2, added: Date.now(), by: 'Self sign-up' }; S.dir.push(u) }
  S.acct = pid
  S.session = token || ''
  S.prof[pid] = S.prof[pid] || { access: 'none' }
  if (p) applyServer(pid, p)
  relink()
  save()
  startSync()
  return u
}

export function logout() {
  const S = getS()
  if (API.on && S.session) apiCall('POST', '/api/logout').catch(() => {})
  S.session = ''
  S.acct = null
  relink()
  save()
}
