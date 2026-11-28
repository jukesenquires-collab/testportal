export const pad = (n) => String(n).padStart(2, '0')
export const fmtD = (t) => {
  const d = new Date(t)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}
export const fmtT = (t) => {
  const d = new Date(t)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
export const hm = (ts) => `${fmtD(ts)} ${fmtT(ts).slice(0, 5)}`
