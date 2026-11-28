import { useCallback, useEffect, useState } from 'react'
import s from './Page.module.css'
import Gate from './Gate.jsx'
import Button from '../ui/Button.jsx'
import Table from '../ui/Table.jsx'
import { Field, Row, Grid } from '../ui/Field.jsx'
import { StaffTag } from '../ui/Tag.jsx'
import { useModal } from '../ui/Modal.jsx'
import { STAFF_ROLES } from '../lib/constants.js'
import { useStore, save } from '../lib/state.js'
import { API, apiCall } from '../lib/api.js'
import { acct, nick, uBy, sLvl, givable, canStaff, slog, initProfile, relink } from '../lib/staff.js'
import { toast } from '../lib/toast.js'
import { fmtD, hm } from '../lib/format.js'

/* ---------- MDT account requests ---------- */
function Requests({ a }) {
  const S = useStore()
  const [list, setList] = useState(null) // API mode only
  const load = useCallback(() => {
    apiCall('GET', '/api/mdt/requests').then((r) => setList(r.requests || { error: r.message || 'Could not load requests.' }))
      .catch(() => setList({ error: 'Could not reach the bot.' }))
  }, [])
  useEffect(() => { if (API.on) load() }, [load])

  const decideApi = (discordId, decision) =>
    apiCall('POST', '/api/mdt/requests/decide', { discordId, decision }).then((r) => {
      toast(r.ok ? (decision === 'accept' ? 'Accepted. The member has been messaged.' : 'Declined. The member has been messaged.') : (r.message || 'Could not save that.'), !r.ok)
      load()
    }).catch(() => toast('Could not reach the bot.', true))

  const decideLocal = (id, decision) => {
    const r = S.mdtreq.find((x) => String(x.id) === String(id))
    if (!r || r.status !== 'pending' || sLvl(a) < 3) { toast('You cannot decide this request.', true); return }
    if (r.pid === a.pid && a.staff !== 'Owner') { toast('You cannot approve your own request.', true); return }
    r.status = decision === 'accept' ? 'approved' : 'denied'; r.by = nick(a); r.decided = Date.now()
    const pr = (S.prof[r.pid] = S.prof[r.pid] || { access: 'none' })
    if (decision === 'accept') initProfile(r.pid, r.username, r.email); else pr.access = 'denied'
    slog(`MDT request for ${r.pid} - ${r.username} ${r.status}`)
    relink(); save()
    toast(`${r.username} ${decision === 'accept' ? 'was accepted.' : 'was declined.'} The bot would DM them.`)
  }

  if (sLvl(a) < 3) return null
  let rows, empty = 'No requests are waiting.'
  if (API.on) {
    if (list === null) return <><h3 className={s.h2}>MDT account requests</h3><p>Loading requests...</p></>
    if (list.error) return <><h3 className={s.h2}>MDT account requests</h3><p>{list.error}</p></>
    rows = list.map((r) => [hm(r.requestedAt), r.pid, r.username, r.email || '', (
      <Row>
        <Button small onClick={() => decideApi(r.discordId, 'accept')}>Accept</Button>
        <Button small variant="red" onClick={() => decideApi(r.discordId, 'decline')}>Decline</Button>
      </Row>
    )])
  } else {
    rows = S.mdtreq.filter((r) => r.status === 'pending').map((r) => [hm(r.ts), r.pid, r.username, r.email, (
      <Row>
        <Button small onClick={() => decideLocal(r.id, 'accept')}>Accept</Button>
        <Button small variant="red" onClick={() => decideLocal(r.id, 'decline')}>Decline</Button>
      </Row>
    )])
  }
  return (
    <>
      <h3 className={s.h2}>MDT account requests</h3>
      <Table heads={['Requested', 'PlayerID', 'Member', 'Email', '']} rows={rows} empty={empty} />
    </>
  )
}

/* ---------- Staff team ---------- */
function RoleCell({ a, member, roles }) {
  const modal = useModal()
  const [role, setRole] = useState(member.staff)
  const save1 = () => {
    if (!canStaff(a, member) || !roles.includes(role)) { toast('You cannot make that change.', true); return }
    if (member.staff === role) { toast(`Already ${role}.`, true); return }
    slog(`${nick(member)}: ${member.staff} to ${role}`); member.staff = role; save(); toast('Role saved.')
  }
  const remove = () => modal.confirm({
    title: 'Remove staff role', message: `Remove ${nick(member)} from the staff team? They stay in the member list.`, danger: true,
    action: () => {
      if (!canStaff(a, member)) { toast('You cannot make that change.', true); return }
      slog(`${nick(member)} removed from ${member.staff}`); member.staff = ''; save(); toast('Staff role removed.')
    },
  })
  return (
    <Row>
      <select value={role} onChange={(e) => setRole(e.target.value)} aria-label={`Role for ${member.username}`}>
        {roles.map((r) => <option key={r}>{r}</option>)}
      </select>
      <Button small onClick={save1}>Save</Button>
      <Button small variant="red" onClick={remove}>Remove</Button>
    </Row>
  )
}

function AddStaff({ a, roles }) {
  const [pid, setPid] = useState('')
  const [user, setUser] = useState('')
  const [role, setRole] = useState(roles[0])
  const S = useStore()
  const submit = (e) => {
    e.preventDefault()
    if (sLvl(a) < 4) { toast('You do not have permission.', true); return }
    const id = pid.trim(), un = user.trim().replace(/^@/, '')
    if (!/^\d{6}$/.test(id)) { toast('A PlayerID is exactly six digits.', true); return }
    if (!/^[A-Za-z0-9._]{2,32}$/.test(un)) { toast('Enter the Discord username without spaces.', true); return }
    if (!roles.includes(role)) { toast('You can only give roles below your own.', true); return }
    let m = uBy(id)
    if (m) {
      if (m.username.toLowerCase() !== un.toLowerCase()) { toast(`PlayerID ${id} belongs to ${m.username}.`, true); return }
      if (!canStaff(a, m)) { toast('You cannot change this member.', true); return }
    } else { m = { pid: id, username: un, staff: '', civops: 2, added: Date.now(), by: nick(a) }; S.dir.push(m) }
    m.staff = role; slog(`${nick(m)} set to ${role}`); save()
    toast(`${nick(m)} is now ${role}.`); setPid(''); setUser('')
  }
  return (
    <form onSubmit={submit} style={{ maxWidth: 720 }}>
      <Grid>
        <Field label="PlayerID"><input value={pid} onChange={(e) => setPid(e.target.value)} required pattern="\d{6}" inputMode="numeric" maxLength={6} placeholder="6 digits" autoComplete="off" /></Field>
        <Field label="Discord username"><input value={user} onChange={(e) => setUser(e.target.value)} required placeholder="username" autoComplete="off" /></Field>
        <Field label="Role"><select value={role} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <option key={r}>{r}</option>)}</select></Field>
      </Grid>
      <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>You can give roles below your own. If the PlayerID is new, they are added to the member list at CivOps 2.</p>
      <Button type="submit">Save staff member</Button>
    </form>
  )
}

export default function Staff() {
  const S = useStore()
  const a = acct()
  if (!a) return <Gate title="Staff" />
  if (!sLvl(a)) return <div className={s.page}><p className={s.crumb}><a href="#hub">&lsaquo; Our Hub</a></p><h1 className={s.h}>Staff</h1><p>This area is for staff only.</p></div>

  const L = sLvl(a), roles = givable(a)
  const team = S.dir.filter((m) => m.staff).sort((x, y) => sLvl(y) - sLvl(x) || x.username.localeCompare(y.username))
  const log = S.stafflog.slice().reverse().slice(0, 30)
  return (
    <div className={s.page}>
      <p className={s.crumb}><a href="#hub">&lsaquo; Our Hub</a></p>
      <h1 className={s.h}>Staff</h1>
      <p className={s.lead}>You are signed in as <b>{a.staff}</b>. {S.dir.length} members and {team.length} staff are registered.</p>
      <Requests a={a} />
      <h3 className={s.h2}>Staff team</h3>
      <Table heads={['PlayerID', 'Member', 'Role', 'Added', 'Actions']}
        rows={team.map((m) => [
          m.pid, m.username, <StaffTag role={m.staff} />, fmtD(m.added),
          canStaff(a, m) ? <RoleCell key={m.pid + m.staff} a={a} member={m} roles={roles} />
            : m.staff === 'Owner' ? <span style={{ color: 'var(--muted)', fontSize: '.9rem' }}>Owner cannot be changed</span> : '',
        ])} />
      {L >= 4 ? (
        <><h3 className={s.h2}>Add or change staff</h3><AddStaff a={a} roles={roles} /></>
      ) : <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>Management and above can add staff and change roles.</p>}
      <h3 className={s.h2}>Activity</h3>
      <Table heads={['Date', 'By', 'Action']} rows={log.map((l) => [hm(l.ts), l.by, l.text])} empty="Nothing has been logged yet." />
    </div>
  )
}

export { STAFF_ROLES }
