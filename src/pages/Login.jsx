import { useEffect, useRef, useState } from 'react'
import s from './Page.module.css'
import d from './Login.module.css'
import Button from '../ui/Button.jsx'
import { Field, Row } from '../ui/Field.jsx'
import { OWNER_PID, OWNER_USER } from '../lib/constants.js'
import { useStore } from '../lib/state.js'
import { API, apiCall } from '../lib/api.js'
import { acct, nick, uBy, completeLogin, logout } from '../lib/staff.js'
import { toast } from '../lib/toast.js'
import { navigate } from '../lib/router.js'

export default function Login() {
  useStore()
  const a = acct()
  const [text, setText] = useState('')
  const [vf, setVf] = useState(null) // null | {mode:'preview'|'api', pid, username, challenge?}
  const timer = useRef(null)

  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null } }
  useEffect(() => stop, [])

  // While waiting for the Discord answer, ask the bot every 2 seconds.
  useEffect(() => {
    if (!vf || vf.mode !== 'api') return undefined
    timer.current = setInterval(() => {
      apiCall('GET', '/api/login/status?id=' + encodeURIComponent(vf.challenge)).then((r) => {
        if (r.status === 'approved' && r.token) {
          stop()
          const p = r.profile || {}
          const u = completeLogin(vf.pid, p.username || vf.username, p, r.token)
          toast(`Welcome, ${nick(u)}.`)
          setVf(null); navigate('hub')
        } else if (r.status === 'denied') { stop(); setVf(null); toast('Login denied on Discord.', true) }
        else if (r.status === 'expired' || r._status === 404) { stop(); setVf(null); toast('That request expired. Try again.', true) }
      }).catch(() => {})
    }, 2000)
    return stop
  }, [vf])

  const start = (e) => {
    e.preventDefault()
    const m = /^\s*(\d{6})\s*-\s*(\S{2,32})\s*$/.exec(text)
    if (!m) { toast(`Enter six digits, a dash, then your Discord username. Example: ${OWNER_PID} - ${OWNER_USER}`, true); return }
    const [, pid, un] = m
    if (API.on) {
      apiCall('POST', '/api/login/start', { pid, username: un }).then((r) => {
        if (!r.id) { toast(r.message || 'Could not start verification.', true); return }
        setVf({ mode: 'api', pid, username: un, challenge: r.id })
      }).catch(() => toast('Could not reach the bot. Try again.', true))
      return
    }
    const u = uBy(pid)
    if (u && u.username.toLowerCase() !== un.toLowerCase()) { toast(`PlayerID ${pid} belongs to a different Discord username.`, true); return }
    setVf({ mode: 'preview', pid, username: u ? u.username : un })
  }

  if (a) {
    return (
      <div className={s.page}><div className={s.box}>
        <h1 className={s.h}>You are signed in</h1>
        <p>Signed in as <b>{nick(a)}</b>.</p>
        <Row><Button href="#hub">Open Our Hub</Button><Button variant="alt" onClick={() => { logout(); navigate('home') }}>Log out</Button></Row>
      </div></div>
    )
  }

  if (vf && vf.mode === 'preview') {
    return (
      <div className={s.page}><div className={s.box}>
        <h1 className={s.h}>Check your Discord</h1>
        <p>The Putney RPC bot sends a private message to the Discord account that owns this PlayerID. Choose <b>Yes</b> only if it was you.</p>
        <div className={d.dm} role="group" aria-label="Preview of the Discord message">
          <div><span className={d.bot}>Putney RPC</span><span className={d.tagbot}>BOT</span></div>
          <div className={d.emb}><b>Login verification</b><br />Someone is trying to log in to Our Hub as <b>{vf.pid} - {vf.username}</b>.<br />Was this you?</div>
          <button className={d.dbtn} onClick={() => { completeLogin(vf.pid, vf.username, null, ''); toast(`Welcome, ${vf.pid} - ${vf.username}.`); setVf(null); navigate('hub') }}>Yes, it was me</button>
          <button className={`${d.dbtn} ${d.no}`} onClick={() => { setVf(null); toast('Login denied. In the live system the bot tells you if someone else tried.', true) }}>No, it was not me</button>
        </div>
        <p className={s.note}><b>Preview.</b> This is a simulated message so you can see the flow. When the bot is connected, the real message arrives in your Discord DMs instead.</p>
        <p><Button variant="alt" onClick={() => setVf(null)}>Cancel</Button></p>
      </div></div>
    )
  }

  if (vf && vf.mode === 'api') {
    return (
      <div className={s.page}><div className={s.box}>
        <h1 className={s.h}>Check your Discord</h1>
        <p>The bot has sent a private message to <b>{vf.pid} - {vf.username}</b>. Open Discord and choose <b>Yes, it was me</b>.</p>
        <p role="status">Waiting for your answer...</p>
        <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>The request expires after 5 minutes. If nothing arrives, check that your Discord privacy settings allow direct messages from server members.</p>
        <p><Button variant="alt" onClick={() => setVf(null)}>Cancel</Button></p>
      </div></div>
    )
  }

  return (
    <div className={s.page}><div className={s.box}>
      <h1 className={s.h}>Log in to Our Hub</h1>
      <p>Enter the nickname the bot gave you in Discord. It starts with your six digit PlayerID, for example <b>{OWNER_PID} - {OWNER_USER}</b>.</p>
      <form onSubmit={start}>
        <Field label="Discord nickname" hint="The bot will send you a message on Discord to confirm it is you.">
          <input name="nick" value={text} onChange={(e) => setText(e.target.value)} required autoComplete="off" placeholder="123456 - username" />
        </Field>
        <Button type="submit">Continue</Button>
      </form>
    </div></div>
  )
}
