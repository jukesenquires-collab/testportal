import s from './Page.module.css'
import Gate from './Gate.jsx'
import { StaffTag, Lvl } from '../ui/Tag.jsx'
import { useStore } from '../lib/state.js'
import { acct, sLvl, accessOf, accessLabel } from '../lib/staff.js'

export default function Hub() {
  useStore()
  const a = acct()
  if (!a) return <Gate />
  return (
    <div className={s.page}>
      <h1 className={s.h}>Our Hub</h1>
      <p className={s.lead}>Choose where to go.</p>
      <div className={s.tiles}>
        <a className={s.tile} href="#mdt">
          <h3>MDT</h3>
          <p>CADs, crime recording, PNC checks, emails, fleet and training for your patrol.</p>
          <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>{accessOf(a.pid) === 'approved' ? 'Account approved' : 'Account request needed'}</p>
          <span>Open MDT &rsaquo;</span>
        </a>
        <a className={s.tile} href="#civops">
          <h3>CivOps Hub</h3>
          <p>Your CivOps rank, the promotions log and the member roster.</p>
          <span>Open CivOps Hub &rsaquo;</span>
        </a>
        {sLvl(a) > 0 && (
          <a className={s.tile} href="#staff">
            <h3>Staff</h3>
            <p>Manage the staff team, assign roles and review activity.</p>
            <span>Open Staff &rsaquo;</span>
          </a>
        )}
      </div>
      <h2 className={s.h2}>Your account</h2>
      <dl className={s.kv}>
        <dt>PlayerID</dt><dd>{a.pid}</dd>
        <dt>Discord username</dt><dd>{a.username}</dd>
        <dt>Staff role</dt><dd>{a.staff ? <StaffTag role={a.staff} /> : 'None'}</dd>
        <dt>MDT account</dt><dd>{accessLabel(a.pid)}</dd>
        <dt>CivOps rank</dt><dd><Lvl level={a.civops} /></dd>
      </dl>
    </div>
  )
}
