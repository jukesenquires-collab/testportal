// One shared store, kept in localStorage under the same key and shape as the MDT
// (public/mdt/index.html), so both apps see the same login and data.
import { useSyncExternalStore } from 'react'
import { KEY, OWNER_PID, OWNER_USER } from './constants.js'

export function seed() {
  return {
    user: null,
    bcu: 'SW',
    me: { name: '', callsign: '', status: 'ON PATROL', cad: null, vehicle: null },
    cads: [], crimes: [], persons: [], vehicles: [], obs: [], channel: [], fleet: [],
    mail: { addresses: [], messages: [] },
    events: [],
    disc: { driving: [], records: [], inv: [] },
    train: { groups: [], comps: {}, notes: [], attempts: [], access: [], trainer: [], cohorts: {} },
    seq: { cad: 1, crime: 1, p: 10001, v: 20001, obs: 1, fleet: 1, evt: 1, att: 1, rec: 1, mail: 1, doc: 1 },
    alerts: false,
    acct: null,
    dir: [{ pid: OWNER_PID, username: OWNER_USER, staff: 'Owner', civops: 3, added: Date.now(), by: 'System' }],
    news: [
      { id: 1, title: 'Putney RPC opens on 27 February 2027', body: 'The countdown is running. Opening day is 27 February 2027 at midnight GMT. Join the Discord server to get your PlayerID before then.', ts: Date.now(), by: 'System' },
      { id: 2, title: 'Log in to Our Hub', body: 'Use the nickname the bot gives you in Discord to log in. From Our Hub you can open the MDT or the CivOps Hub.', ts: Date.now() - 1000, by: 'System' },
      { id: 3, title: 'Find your CivOps rank', body: 'The CivOps Hub shows your rank, the promotions log and the member roster.', ts: Date.now() - 2000, by: 'System' },
    ],
    film: '', civlog: [], stafflog: [], prof: {}, mdtreq: [], csdir: [], session: '',
  }
}

let S = seed()
let version = 0
const subs = new Set()
let afterSave = null

export const getS = () => S

export function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.cads) {
        const d = seed()
        Object.keys(d).forEach((k) => { if (!(k in parsed)) parsed[k] = d[k] })
        S = parsed
        return S
      }
    }
  } catch { /* ignore */ }
  S = seed()
  return S
}

export function setAfterSave(fn) { afterSave = fn }

function notify() {
  version++
  subs.forEach((f) => f())
}

/** Write to localStorage without triggering a server push (used by sync). */
export function persistOnly() {
  try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* ignore */ }
}

/** Persist, schedule a push to the bot, and re-render. */
export function save() {
  persistOnly()
  if (afterSave) afterSave()
  notify()
}

/** Re-render without saving. */
export const touch = notify

/** Change the store: mutate(S) then save. */
export function mutate(fn) {
  const r = fn(S)
  save()
  return r
}

const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
const snapshot = () => version

/** Components call this to re-render whenever the store changes. Returns the store. */
export function useStore() {
  useSyncExternalStore(subscribe, snapshot, snapshot)
  return S
}
