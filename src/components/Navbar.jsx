import s from './Layout.module.css'
import { acct, nick, logout } from '../lib/staff.js'
import { toast } from '../lib/toast.js'
import { navigate } from '../lib/router.js'

const NAV = [['home', 'Home'], ['development', 'Development'], ['countdown', 'Launch countdown'], ['hub', 'Our Hub']]

export default function Navbar({ page }) {
  const a = acct()
  const active = ['civops', 'staff', 'login', 'mdt'].includes(page) ? 'hub' : page
  const out = (e) => { e.preventDefault(); logout(); navigate('home'); toast('You have been logged out.') }
  return (
    <header className={s.head}>
      <div className={s.in}>
        <div className={s.top}>
          <a className={s.brand} href="#home" aria-label="Putney RPC home">
            <img src="/logo.png" width="36" height="36" alt="" />
            <span className={s.title}>Putney RPC</span>
          </a>
          <div className={s.acct}>
            {a ? <>Signed in as <b>{nick(a)}</b> &nbsp;<a href="#home" onClick={out}>Log out</a></> : <a href="#login">Log in</a>}
          </div>
        </div>
      </div>
      <div className={s.bar}>
        <div className={s.in}>
          <nav className={s.nav} aria-label="Main">
            {NAV.map(([k, label]) => <a key={k} href={`#${k}`} aria-current={k === active ? 'page' : undefined}>{label}</a>)}
          </nav>
        </div>
      </div>
    </header>
  )
}
