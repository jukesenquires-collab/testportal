import s from './Layout.module.css'
import { useModal } from '../ui/Modal.jsx'

const LEGAL = {
  terms: ['Terms of Service', 'This system is for roleplay and training only. Do not enter real personal data, real police data or anything that could identify a real person.'],
  privacy: ['Privacy Notice', 'Putney RPC keeps what you type in this browser and, when the community bot is connected, in the bot’s database so staff and other players can see shared records. Do not enter anything private.'],
  safety: ['Safety Information', 'This is a game tool. In a real emergency, contact the emergency services on 999. If you feel unsafe or upset, step away and speak to someone you trust.'],
}

export function useLegal() {
  const m = useModal()
  return (k) => m.open({ title: LEGAL[k][0], body: <p style={{ margin: 0 }}>{LEGAL[k][1]}</p> })
}

export default function Footer() {
  const legal = useLegal()
  return (
    <footer className={s.foot}>
      <div className={s.in}>
        <p>
          <button className={s.linkBtn} onClick={() => legal('terms')}>Terms</button>
          <button className={s.linkBtn} onClick={() => legal('privacy')}>Privacy</button>
          <button className={s.linkBtn} onClick={() => legal('safety')}>Safety</button>
        </p>
        <p>Putney RPC is a fictional roleplay community. Nothing here is a real service.</p>
      </div>
    </footer>
  )
}
