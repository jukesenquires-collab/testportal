import s from './ui.module.css'

export function Field({ label, hint, children }) {
  return (
    <label className={s.field}>
      <span className={s.label}>{label}</span>
      {children}
      {hint && <span className={s.hint}>{hint}</span>}
    </label>
  )
}
export const Row = ({ children }) => <div className={s.row}>{children}</div>
export const Grid = ({ children }) => <div className={s.grid}>{children}</div>
