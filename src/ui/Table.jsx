import s from './ui.module.css'

export default function Table({ heads, rows, empty = 'Nothing to show yet.' }) {
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr>{heads.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length
            ? rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)
            : <tr><td className={s.empty} colSpan={heads.length}>{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
