import s from './Page.module.css'
import Button from '../ui/Button.jsx'

export default function Gate({ title = 'Our Hub' }) {
  return (
    <div className={s.page}>
      <h1 className={s.h}>{title}</h1>
      <p>Log in with your PlayerID to open the MDT and the CivOps Hub.</p>
      <p><Button href="#login">Log in</Button></p>
    </div>
  )
}
