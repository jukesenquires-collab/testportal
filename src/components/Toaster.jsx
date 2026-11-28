import { useToasts } from '../lib/toast.js'
import s from './Toaster.module.css'

export default function Toaster() {
  const items = useToasts()
  return (
    <div className={s.wrap} role="status" aria-live="polite">
      {items.map((t) => <div key={t.id} className={`${s.t} ${t.bad ? s.bad : ''}`}>{t.msg}</div>)}
    </div>
  )
}
