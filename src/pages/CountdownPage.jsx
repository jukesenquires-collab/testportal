import s from './Page.module.css'
import Button from '../ui/Button.jsx'
import Countdown from '../components/Countdown.jsx'

export default function CountdownPage() {
  return (
    <div className={s.page}>
      <h1 className={s.h1}>Launch countdown</h1>
      <p className={s.lead}>Putney RPC opens on 27 February 2027. The countdown runs to midnight GMT at the start of that day.</p>
      <Countdown />
      <p><Button href="#hub">Go to Our Hub</Button></p>
    </div>
  )
}
