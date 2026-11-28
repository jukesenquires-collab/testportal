import s from './Page.module.css'
import Button from '../ui/Button.jsx'
import Countdown from '../components/Countdown.jsx'
import { useStore } from '../lib/state.js'
import { acct } from '../lib/staff.js'
import { fmtD } from '../lib/format.js'

export default function Home() {
  const S = useStore()
  const a = acct()
  const posts = S.news.slice().sort((x, y) => y.ts - x.ts).slice(0, 4)
  return (
    <div className={s.page}>
      <div className={s.cols}>
        <div>
          <h1 className={s.h1}>Putney RPC</h1>
          <p className={s.lead}>A South West London-based Roblox roleplay community, dedicated to providing an immersive and realistic London roleplay experience. Based in Putney, our community aims to recreate the atmosphere, infrastructure and everyday activities of London through organised and engaging roleplay.

We are committed to maintaining a professional and well-structured environment, encouraging realistic scenarios, community involvement and high-quality roleplay.
</p>
          <p><Button href={a ? '#hub' : '#login'}>{a ? 'Go to Our Hub' : 'Log in to Our Hub'}</Button></p>
          <div className={s.mt}><Countdown /></div>
          <h2 className={s.h2}>Latest updates</h2>
          {posts.length ? (
            <ul className={s.news}>
              {posts.map((p) => (
                <li key={p.id}>
                  <h3><a href="#development">{p.title}</a></h3>
                  <p>{p.body.length > 140 ? p.body.slice(0, 137) + '...' : p.body}</p>
                  <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>{fmtD(p.ts)}</p>
                </li>
              ))}
            </ul>
          ) : <p style={{ color: 'var(--muted)' }}>No updates have been posted yet.</p>}
        </div>
        <aside className={s.side}>
          <h2>In Our Hub</h2>
          <ul>
            <li><a href="#mdt">MDT</a></li>
            <li><a href="#civops">CivOps Hub</a></li>
            <li><a href="#hub">Staff area</a></li>
          </ul>
          <h2>Community</h2>
          <ul>
            <li><a href="#development">Development news</a></li>
            <li><a href="#countdown">Launch countdown</a></li>
          </ul>
        </aside>
      </div>
    </div>
  )
}
