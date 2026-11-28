import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import s from './Modal.module.css'
import Button from './Button.jsx'

const Ctx = createContext(null)
export const useModal = () => useContext(Ctx)

/** Wrap the app once. useModal().open({ title, body }) shows a dialog; close() hides it. */
export function ModalProvider({ children }) {
  const [m, setM] = useState(null)
  const close = useCallback(() => setM(null), [])
  const open = useCallback((cfg) => setM(cfg), [])
  const confirm = useCallback(({ title, message, action, danger }) =>
    setM({ title, body: (
      <>
        <p style={{ margin: 0 }}>{message}</p>
        <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
          <Button variant={danger ? 'red' : undefined} onClick={() => { setM(null); action() }}>Confirm</Button>
          <Button variant="alt" onClick={() => setM(null)}>Cancel</Button>
        </div>
      </>
    ) }), [])
  return (
    <Ctx.Provider value={{ open, close, confirm }}>
      {children}
      {m && <Dialog title={m.title} onClose={close}>{m.body}</Dialog>}
    </Ctx.Provider>
  )
}

function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    const first = el && el.querySelector('input:not([type=hidden]),select,textarea')
    if (first) first.focus(); else if (el) el.focus()
    const key = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className={s.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={s.dialog} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className={s.head}>
          <h2>{title}</h2>
          <button className={s.x} onClick={onClose} aria-label="Close">&times;</button>
        </div>
        {children}
      </div>
    </div>
  )
}
