import s from './ui.module.css'

export default function Tabs({ tabs, value, onChange }) {
  return (
    <div className={s.tabs} role="tablist">
      {tabs.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={k === value} className={`${s.tab} ${k === value ? s.tabOn : ''}`} onClick={() => onChange(k)}>{label}</button>
      ))}
    </div>
  )
}
