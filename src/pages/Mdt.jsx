import { useEffect, useState } from 'react'
import s from './Page.module.css'
import Gate from './Gate.jsx'
import Button from '../ui/Button.jsx'
import { Field, Row } from '../ui/Field.jsx'
import { DIVS } from '../lib/constants.js'
import { useStore, save } from '../lib/state.js'
import { API, apiCall } from '../lib/api.js'
import { acct, nick, sLvl, initProfile, relink, applyServer, syncMe, logout, accessOf } from '../lib/staff.js'
import { toast } from '../lib/toast.js'
import { navigate } from '../lib/router.js'
import { useLegal } from '../components/Footer.jsx'

/** Where the MDT screens (CADs, PNC, fleet...) live. They keep using the same shared data. */
export const MDT_URL = '/mdt/#mdt'

function Request({ a, pr }) {
  const S = useStore()
  const legal = useLegal()
  const [email, setEmail] = useState(pr.email || '')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)

  const done = () => {
    const p = (S.prof[a.pid] = S.prof[a.pid] || { access: 'none' })
    p.email = email.trim(); p.access = 'pending'; save(); toast('Request sent. An admin will review it.')
  }
  const submit = (e) => {
    e.preventDefault()
    const addr = email.trim()
    if (API.on) {
      setBusy(true)
      apiCall('POST', '/api/mdt/request', { email: addr }).then((r) => {
        setBusy(false)
        if (r._status === 401) { toast('Your login expired. Log in again.', true); logout(); navigate('login'); return }
        if (r.status === 'approved') { applyServer(a.pid, { mdt: 'approved', email: addr }); relink(); save(); return }
        if (r.status !== 'pending') { toast(r.message || 'Could not send the request.', true); return }
        done()
      }).catch(() => { setBusy(false); toast('Could not reach the bot. Try again.', true) })
      return
    }
    S.mdtreq = S.mdtreq.filter((r) => !(r.pid === a.pid && r.status === 'pending'))
    S.mdtreq.push({ id: S.seq.rec++, pid: a.pid, username: a.username, email: addr, ts: Date.now(), status: 'pending', by: '', decided: 0 })
    done()
  }

  return (
    <div className={s.page}><div className={s.box}>
      <h1 className={s.h}>Request an MDT account</h1>
      {pr.access === 'denied' && <p style={{ borderLeft: '5px solid var(--red)', paddingLeft: 12 }}>Your last request was declined. You can send a new one.</p>}
      <form onSubmit={submit}>
        <Field label="Email address"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" autoComplete="off" /></Field>
        <Field label="Username"><input readOnly value={a.username} /></Field>
        <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>An admin has to accept your request before you can use the MDT. You choose your callsign when you book on.</p>
        <label style={{ display: 'flex', gap: 10, margin: '16px 0', alignItems: 'flex-start' }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} required style={{ marginTop: 5 }} />
          <span>I have read and agree to the <a href="#mdt" onClick={(e) => { e.preventDefault(); legal('terms') }}>Terms of Service</a> and I understand the <a href="#mdt" onClick={(e) => { e.preventDefault(); legal('privacy') }}>Privacy Notice</a> and the <a href="#mdt" onClick={(e) => { e.preventDefault(); legal('safety') }}>Safety Information</a>.</span>
        </label>
        <Row><Button type="submit" disabled={busy}>Request account</Button><Button variant="alt" href="#hub">Cancel</Button></Row>
      </form>
    </div></div>
  )
}

function Pending({ a }) {
  const check = () => {
    if (API.on) syncMe().then(() => toast('Status updated.'))
    else toast('Still waiting for an admin.')
  }
  return (
    <div className={s.page}><div className={s.box}>
      <h1 className={s.h}>Request sent</h1>
      <p>Your request for <b>{nick(a)}</b> is waiting for an admin.</p>
      <p style={{ color: 'var(--muted)' }}>{API.on ? 'The bot will send you a Discord message as soon as it is decided.' : 'Preview: an admin accepts it from the Staff page in Our Hub.'}</p>
      <Row><Button onClick={check}>Check status</Button><Button variant="alt" href="#hub">Back to Our Hub</Button></Row>
    </div></div>
  )
}

function BookOn({ a }) {
  const S = useStore()
  const me = S.prof[a.pid].me
  const [div, setDiv] = useState('All')
  const [cs, setCs] = useState(me.callsign || '')

  const known = []
  const seen = {}
  S.csdir.forEach((c) => { if ((div === 'All' || c.div === div) && !seen[c.callsign]) { seen[c.callsign] = 1; known.push(c) } })

  const submit = (e) => {
    e.preventDefault()
    const call = cs.trim().toUpperCase().replace(/\s+/g, '')
    if (!/^[A-Z0-9-]{2,12}$/.test(call)) { toast('A callsign is 2 to 12 letters or numbers, for example SW10.', true); return }
    me.callsign = call; me.division = div === 'All' ? '' : div; me.booked = true; me.status = 'ON PATROL'
    const row = S.csdir.find((c) => c.callsign === call)
    if (row) row.div = me.division || row.div; else S.csdir.push({ callsign: call, div: me.division })
    // If that callsign is already on an open CAD, join it.
    const cad = S.cads.find((x) => x.status !== 'CLOSED' && x.attached.includes(call))
    let added = ''
    if (cad) {
      me.cad = cad.ref; me.status = 'COMMITTED'
      if (!cad.history.includes(call)) cad.history.push(call)
      cad.comments.push({ ts: Date.now(), user: me.name, type: 'UNIT', text: `${call} booked on and added to this CAD.` })
      added = ` You were added to CAD ${cad.ref}.`
    }
    relink(); save(); toast(`Booked on as ${call}.${added}`)
    window.location.assign(MDT_URL)
  }

  return (
    <div className={s.page}>
      <p className={s.crumb}><a href="#hub">&lsaquo; Our Hub</a></p>
      <h1 className={s.h}>MDT - Book On</h1>
      <p>There is not currently a patrol event ongoing for which you have a duty booked, but you can still book onto the CAD directly below.</p>
      <form onSubmit={submit} style={{ maxWidth: 560 }}>
        <Field label="Filter Callsigns by Division:">
          <select value={div} onChange={(e) => setDiv(e.target.value)}>{['All', ...DIVS].map((d) => <option key={d}>{d}</option>)}</select>
        </Field>
        <Field label="Callsign:" hint="If the callsign is already booked on CAD, you will be added to it.">
          <input value={cs} onChange={(e) => setCs(e.target.value)} list="callsigns" required autoComplete="off" maxLength={12} style={{ textTransform: 'uppercase' }} />
          <datalist id="callsigns">{known.map((c) => <option key={c.callsign} value={c.callsign}>{c.div}</option>)}</datalist>
        </Field>
        <Button type="submit">Book On</Button>
      </form>
    </div>
  )
}

export default function Mdt() {
  const S = useStore()
  const a = acct()
  const pr = a ? S.prof[a.pid] || { access: 'none' } : null

  // Administration Team and above do not need to request an account.
  useEffect(() => {
    if (a && pr.access !== 'approved' && sLvl(a) >= 3) { initProfile(a.pid, a.username, pr.email); relink(); save() }
  }, [a, pr])

  const approved = !!a && accessOf(a.pid) === 'approved' && S.prof[a.pid].me
  const booked = approved && S.prof[a.pid].me.booked
  useEffect(() => { if (booked) window.location.assign(MDT_URL) }, [booked])

  if (!a) return <Gate title="MDT" />
  if (!approved) return pr.access === 'pending' ? <Pending a={a} /> : <Request a={a} pr={pr} />
  if (booked) return <div className={s.page}><p>Opening the MDT...</p></div>
  return <BookOn a={a} />
}
