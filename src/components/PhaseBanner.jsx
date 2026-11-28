import s from './Layout.module.css'

export default function PhaseBanner() {
  return (
    <div className={s.phase}>
      <div className={s.in}><span className={s.phaseTag}>Pre-launch</span>Putney RPC opens on 27 February 2027.</div>
    </div>
  )
}
