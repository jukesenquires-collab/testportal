import { useEffect, useState } from 'react'
import s from './Countdown.module.css'
import { LAUNCH } from '../lib/constants.js'
import { pad } from '../lib/format.js'

function parts() {
  const d = LAUNCH - Date.now()
  if (d <= 0) return { done: true, d: 0, h: 0, m: 0, s: 0 }
  const t = Math.floor(d / 1000)
  return { done: false, d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }
}

export default function Countdown() {
  const [c, setC] = useState(parts)
  useEffect(() => {
    const id = setInterval(() => setC(parts()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className={s.panel}>
      <h2>{c.done ? 'The countdown is complete.' : 'Opening on 27 February 2027'}</h2>
      <p>Midnight GMT, at the start of the day</p>
      <div className={s.cd} role="timer" aria-label="Time until launch">
        {[['Days', c.d], ['Hours', c.h], ['Minutes', c.m], ['Seconds', c.s]].map(([label, v]) => (
          <div key={label}><b>{pad(v)}</b><span>{label}</span></div>
        ))}
      </div>
    </div>
  )
}
