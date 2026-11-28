import { useState } from 'react'
import s from './Page.module.css'
import u from '../ui/ui.module.css'
import Gate from './Gate.jsx'
import Button from '../ui/Button.jsx'
import Table from '../ui/Table.jsx'
import Tabs from '../ui/Tabs.jsx'
import { Field, Row } from '../ui/Field.jsx'
import { StaffTag, Lvl } from '../ui/Tag.jsx'
import { useModal } from '../ui/Modal.jsx'
import { CIVOPS } from '../lib/constants.js'
import { useStore, save } from '../lib/state.js'
import { API, apiCall } from '../lib/api.js'
import { pull } from '../lib/sync.js'
import { acct, nick, uBy, sLvl, civName, civRoleIds, canCiv, slog } from '../lib/staff.js'
import { toast } from '../lib/toast.js'
import { hm } from '../lib/format.js'

const logRow = (c) => [
  hm(c.ts), c.name,
  <span className={c.to > c.from ? u.up : u.down}>{civName(c.from)} &rarr; {civName(c.to)}</span>,
  c.by, c.reason,
]
const LOG_HEADS = ['Date', 'Member', 'Change', 'By', 'Reason']

/** Shown after a change when the bot is NOT connected: the roles must be changed by hand. */
function ManualRoles({ from, to, onClose }) {
  const verb = to > from ? 'Add' : 'Remove'
  return (
    <>
      <h3 style={{ margin: '14px 0 6px' }}>Apply in Discord</h3>
      <p style={{ color: 'var(--muted)', fontSize: '.9rem', margin: '0 0 8px' }}>This site is not linked to the bot, so it cannot change Discord roles. Use the bot&rsquo;s /{to > from ? 'promote' : 'demote'} command for each role below.</p>
      {civRoleIds(from, to).map((r) => (
        <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 6 }}>
          <span><b>{verb}</b> {r.name} <span style={{ color: 'var(--muted)' }}>({r.id})</span></span>
          <Button small variant="alt" onClick={() => navigator.clipboard && navigator.clipboard.writeText(r.id).then(() => toast('Role ID copied.'))}>Copy role ID</Button>
        </div>
      ))}
      <p><Button onClick={onClose}>Done</Button></p>
    </>
  )
}

function RankForm({ target, startTo, close }) {
  const modal = useModal()
  const S = useStore()
  const [to, setTo] = useState(startTo)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = (e) => {
    e.preventDefault()
    const a = acct(), t = uBy(target.pid)
    if (!t || !canCiv(a, t)) { toast('You cannot change this member.', true); return }
    const from = t.civops
    if (to === from) { toast('That is already their rank.', true); return }
    const why = reason.trim()
    if (!why) { toast('Add a reason.', true); return }

    // Connected to the bot: it changes the Discord roles AND writes the log, then we pull it.
    if (API.on) {
      setBusy(true)
      apiCall('POST', '/api/civops/set', { pid: t.pid, to, reason: why }).then((r) => {
        setBusy(false)
        if (!r.ok) { toast(r.message || 'The bot could not change the Discord roles.', true); return }
        t.civops = to; save(); pull()
        modal.open({ title: 'Rank updated', body: (
          <>
            <p style={{ margin: 0 }}>{nick(t)} is now <b>{civName(to)}</b>.</p>
            <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>The bot has changed their Discord roles and recorded this in the promotions log.</p>
            <p><Button onClick={modal.close}>Done</Button></p>
          </>
        ) })
      }).catch(() => { setBusy(false); toast('Could not reach the bot.', true) })
      return
    }

    // Not connected: keep a local log and show the roles to change by hand.
    t.civops = to
    S.civlog.push({ ts: Date.now(), pid: t.pid, name: nick(t), from, to, by: nick(a), reason: why })
    slog(`${nick(t)}: ${civName(from)} to ${civName(to)}`)
    save()
    modal.open({ title: 'Rank updated', body: (
      <>
        <p style={{ margin: 0 }}>{nick(t)} is now <b>{civName(to)}</b>.</p>
        <ManualRoles from={from} to={to} onClose={modal.close} />
      </>
    ) })
  }

  return (
    <form onSubmit={submit}>
      <p style={{ marginTop: 0 }}>{nick(target)} is currently <b>{civName(target.civops)}</b>.</p>
      <Field label="New rank">
        <select value={to} onChange={(e) => setTo(+e.target.value)}>
          {[3, 2, 1, 0].map((l) => <option key={l} value={l}>{civName(l)}</option>)}
        </select>
      </Field>
      <Field label="Reason (saved in the promotions log)">
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="Why is this changing?" />
      </Field>
      <Row><Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save rank'}</Button></Row>
    </form>
  )
}

export default function CivOps() {
  const S = useStore()
  const modal = useModal()
  const a = acct()
  const [tab, setTab] = useState('overview')
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  if (!a) return <Gate title="CivOps Hub" />

  const change = (target, d) => {
    const to = Math.max(0, Math.min(3, target.civops + d))
    modal.open({ title: `${d > 0 ? 'Promote' : 'Demote'} ${target.username}`, body: <RankForm target={target} startTo={to} close={modal.close} /> })
  }

  let body
  if (tab === 'overview') {
    const count = (l) => S.dir.filter((x) => x.civops === l).length
    const mine = S.civlog.filter((c) => c.pid === a.pid).slice(-5).reverse()
    body = (
      <>
        <div className={s.rank}>
          <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>Your rank</p>
          <p className={s.big}>{civName(a.civops)}</p>
          <p>{nick(a)}</p>
        </div>
        <h3 className={s.h2}>Rank ladder</h3>
        <Table heads={['Rank', 'Discord role ID', 'Members', '']}
          rows={CIVOPS.slice().reverse().map((c) => [
            <Lvl level={c.lvl} />, <span className={u.mono}>{c.id}</span>, count(c.lvl),
            <Button small variant="alt" onClick={() => navigator.clipboard && navigator.clipboard.writeText(c.id).then(() => toast('Role ID copied.'))}>Copy ID</Button>,
          ]).concat([[<Lvl level={0} />, '', count(0), '']])} />
        <h3 className={s.h2}>Your recent changes</h3>
        {mine.length ? <Table heads={LOG_HEADS} rows={mine.map(logRow)} /> : <p>No rank changes have been recorded for you yet.</p>}
      </>
    )
  } else if (tab === 'promotions') {
    const needle = term.toLowerCase()
    const log = S.civlog.slice().reverse()
      .filter((c) => !needle || [c.name, c.by, c.reason, civName(c.from), civName(c.to)].join(' ').toLowerCase().includes(needle))
      .slice(0, 100)
    body = (
      <>
        <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()) }} style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <input style={{ flex: 1, minWidth: 200 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by member, rank or reason" aria-label="Search promotions" />
          <Button type="submit">Search</Button>
        </form>
        <Table heads={LOG_HEADS} rows={log.map(logRow)} empty="No promotions or demotions have been recorded yet." />
      </>
    )
  } else {
    const users = S.dir.slice().sort((x, y) => y.civops - x.civops || x.username.localeCompare(y.username))
    body = (
      <>
        <Table heads={['PlayerID', 'Member', 'Staff role', 'CivOps rank', '']}
          rows={users.map((m) => [
            m.pid, m.username, <StaffTag role={m.staff} />, <Lvl level={m.civops} />,
            canCiv(a, m) ? (
              <Row>
                <Button small disabled={m.civops >= 3} onClick={() => change(m, 1)}>Promote</Button>
                <Button small variant="alt" disabled={m.civops <= 0} onClick={() => change(m, -1)}>Demote</Button>
              </Row>
            ) : '',
          ])} />
        {sLvl(a) < 3 && <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>Administration Team and above can promote and demote.</p>}
        {API.on && sLvl(a) >= 3 && <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>Changes here are applied to Discord by the bot and recorded in the promotions log.</p>}
      </>
    )
  }

  return (
    <div className={s.page}>
      <p className={s.crumb}><a href="#hub">&lsaquo; Our Hub</a></p>
      <h1 className={s.h}>CivOps Hub</h1>
      <Tabs tabs={[['overview', 'Overview'], ['promotions', 'Promotions'], ['roster', 'Roster']]} value={tab} onChange={setTab} />
      {body}
    </div>
  )
}
